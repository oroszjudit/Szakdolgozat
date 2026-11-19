// run the admin panel; data minimisation: admins see totals only, never the
// individual sessions, and every change goes into user_log (the audit log)
const knex = require("../db");
const { badRequest, forbidden, notFound } = require("../lib/errors");
const { ensureAnotherAdmin } = require("../lib/accounts");
const { streakFromDayKeys, dayKey, previousDayKey, DEFAULT_TIMEZONE } = require("../lib/time");
const { ACHIEVEMENT_COUNT, DEFAULT_THEME_ID } = require("../lib/catalog");

const DAY_MS = 24 * 60 * 60 * 1000;
const ADMIN_ACTIONS = ["role", "suspend", "reactivate", "delete"];

// ---------- Reading ----------

// list every user with their totals, newest first
async function listUsers() {
  // count the totals with subqueries, so one query is enough for the whole list
  const rows = await knex("users as u")
    .join("role as r", "u.role_id", "r.role_id")
    .leftJoin("user_settings as s", "u.user_id", "s.user_id")
    .select(
      "u.user_id",
      "u.username",
      "u.email",
      "u.major",
      "u.status",
      "u.created_at",
      "u.last_active_at",
      "r.role_name",
      "s.theme_id",
      "s.timezone",
      knex.raw(`(SELECT COUNT(*) FROM study_sessions ss WHERE ss.user_id = u.user_id AND ss.deleted_at IS NULL)::int AS sessions`),
      knex.raw(`(SELECT COALESCE(SUM(ss.study_time), 0) FROM study_sessions ss WHERE ss.user_id = u.user_id AND ss.deleted_at IS NULL)::bigint AS seconds`),
      knex.raw(`(SELECT COUNT(*) FROM achievements a WHERE a.user_id = u.user_id)::int AS achievements`)
    )
    .orderBy("u.created_at", "desc");

  // collect the days with a session, in each user's own time zone (for the streak)
  const days = await knex.raw(
    `SELECT ss.user_id,
            ARRAY_AGG(DISTINCT TO_CHAR(ss.completed_at AT TIME ZONE COALESCE(s.timezone, ?), 'YYYY-MM-DD')) AS days
       FROM study_sessions ss
       LEFT JOIN user_settings s ON s.user_id = ss.user_id
      WHERE ss.deleted_at IS NULL
      GROUP BY ss.user_id`,
    [DEFAULT_TIMEZONE]
  );
  const daysByUser = new Map(days.rows.map((r) => [r.user_id, new Set(r.days)]));

  return rows.map((u) => ({
    id: u.user_id,
    name: u.username,
    email: u.email,
    major: u.major || "",
    role: u.role_name,
    status: u.status,
    joinedAt: new Date(u.created_at).toISOString(),
    lastActiveAt: new Date(u.last_active_at).toISOString(),
    sessions: u.sessions,
    hours: Math.round((Number(u.seconds) / 3600) * 10) / 10,
    streak: streakFromDayKeys(daysByUser.get(u.user_id) || new Set(), u.timezone),
    achievements: u.achievements,
    achievementTotal: ACHIEVEMENT_COUNT,
    theme: u.theme_id || DEFAULT_THEME_ID,
  }));
}

// count the system-wide numbers, no personal data; the daily chart uses the admin's own time zone
async function systemStats(admin_id) {
  const settings = await knex("user_settings").where({ user_id: admin_id }).first("timezone");
  const zone = settings?.timezone || DEFAULT_TIMEZONE;
  const weekAgo = new Date(Date.now() - 7 * DAY_MS);

  const [{ total, active, suspended }] = await knex("users").select(
    knex.raw("COUNT(*)::int AS total"),
    knex.raw("COUNT(*) FILTER (WHERE last_active_at > ?)::int AS active", [weekAgo]),
    knex.raw("COUNT(*) FILTER (WHERE status = 'suspended')::int AS suspended")
  );
  const [{ sessions, seconds }] = await knex("study_sessions")
    .whereNull("deleted_at")
    .select(knex.raw("COUNT(*)::int AS sessions"), knex.raw("COALESCE(SUM(study_time), 0)::bigint AS seconds"));

  // count the sessions per day for the last 14 days (15 days are loaded, so time zones cannot cut off the first day)
  const keys = [dayKey(new Date(), zone)];
  while (keys.length < 14) keys.unshift(previousDayKey(keys[0]));
  const recent = await knex("study_sessions")
    .whereNull("deleted_at")
    .where("completed_at", ">=", new Date(Date.now() - 15 * DAY_MS))
    .pluck("completed_at");
  const counts = Object.fromEntries(keys.map((k) => [k, 0]));
  for (const date of recent) {
    const k = dayKey(date, zone);
    if (k in counts) counts[k]++;
  }

  return {
    totalUsers: total,
    activeThisWeek: active,
    totalSessions: sessions,
    totalHours: Math.round(Number(seconds) / 3600),
    suspended,
    daily: keys.map((k) => ({ date: `${k}T12:00:00.000Z`, sessions: counts[k] })),
  };
}

// list the latest 200 admin actions, newest first
async function auditLog() {
  const rows = await knex("user_log as l")
    .leftJoin("users as a", "l.created_by", "a.user_id")
    .whereIn("l.operation", ADMIN_ACTIONS)
    .orderBy("l.created_at", "desc")
    .limit(200)
    .select("l.user_log_id", "l.created_at", "l.operation", "l.value", "l.username", "l.name", "a.username as admin_name");
  return rows.map((r) => ({
    id: r.user_log_id,
    at: new Date(r.created_at).toISOString(),
    admin: r.admin_name || r.name || "?", // fall back to the saved name: the admin may have been deleted since
    action: r.operation,
    value: r.value,
    target: r.username,
  }));
}

// ---------- Changes ----------

// load and lock the target user; admins cannot act on themselves (no lock-out)
async function targetUser(trx, admin, user_id) {
  if (Number(user_id) === admin.user_id) throw forbidden("self_action", "You cannot change your own account here");
  const user = await trx("users")
    .join("role", "users.role_id", "role.role_id")
    .where("users.user_id", user_id)
    .first("users.user_id", "users.username", "users.email", "users.status", "role.role_name")
    .forUpdate("users");
  if (!user) throw notFound("user_not_found", "No such user");
  return user;
}

// write an admin action into the audit log, with a snapshot of the target's name and email
const log = (trx, admin, target, operation, value = null) =>
  trx("user_log").insert({
    user_id: target.user_id,
    username: target.username,
    email: target.email,
    name: admin.username,
    operation,
    value,
    created_by: admin.user_id,
  });

async function setRole(admin, user_id, roleName) {
  return knex.transaction(async (trx) => {
    const target = await targetUser(trx, admin, user_id);
    const role = await trx("role").where({ role_name: roleName }).first("role_id");
    if (!role) throw badRequest("invalid_role");
    if (target.role_name === roleName) return { ok: true };
    if (target.role_name === "admin") await ensureAnotherAdmin(trx, target.user_id);

    await trx("users").where({ user_id: target.user_id }).update({ role_id: role.role_id, updated_at: trx.fn.now() });
    await log(trx, admin, target, "role", roleName);
    return { ok: true };
  });
}

async function setStatus(admin, user_id, status) {
  if (!["active", "suspended"].includes(status)) throw badRequest("invalid_status");
  return knex.transaction(async (trx) => {
    const target = await targetUser(trx, admin, user_id);
    if (target.status === status) return { ok: true };
    if (status === "suspended" && target.role_name === "admin") await ensureAnotherAdmin(trx, target.user_id);

    await trx("users").where({ user_id: target.user_id }).update({ status, updated_at: trx.fn.now() });
    await log(trx, admin, target, status === "suspended" ? "suspend" : "reactivate");
    return { ok: true };
  });
}

// delete the account and (cascade) all of its data; the audit entry stays with a name snapshot
async function deleteUser(admin, user_id) {
  return knex.transaction(async (trx) => {
    const target = await targetUser(trx, admin, user_id);
    if (target.role_name === "admin") await ensureAnotherAdmin(trx, target.user_id);

    await log(trx, admin, target, "delete");
    await trx("users").where({ user_id: target.user_id }).del();
    return { ok: true };
  });
}

module.exports = { listUsers, systemStats, auditLog, setRole, setStatus, deleteUser };
