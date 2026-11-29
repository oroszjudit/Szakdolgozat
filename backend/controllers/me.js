// handle everything that belongs to the signed-in user: the full app state,
// profile, settings, subjects, the custom timer and the cat;
// every query is filtered by the signed-in user's id, so nobody can reach someone else's data
const knex = require("../db");
const { loadPublicUser } = require("./auth");
const { readProgress, syncProgress, activeSessions, fishEarned } = require("../lib/progress");
const { ensureAnotherAdmin } = require("../lib/accounts");
const { badRequest, forbidden, conflict } = require("../lib/errors");
const { hashPassword, verifyPassword, isStrongPassword } = require("../lib/password");
const { validTimezone, dayKey } = require("../lib/time");
const {
  NAME_RE,
  cleanText,
  hasVisibleText,
  SUBJECT_MAX_LENGTH,
  DEFAULT_CAT_NAME,
  DEFAULT_FUR,
  FURS,
  RHYTHMS,
  STUDY_PREFS,
  PREFERENCE_KEYS,
  DEFAULT_PREFERENCES,
  ALL_THEMES,
  CUSTOM_LIMITS,
  FEEDS_PER_DAY,
  equippedError,
  normalizeEquipped,
} = require("../lib/catalog");

const inRange = (value, { min, max }) => Number.isInteger(value) && value >= min && value <= max;

// ---------- Reading ----------

async function listSubjects(db, user_id) {
  return db("subjects").where({ user_id }).orderBy([{ column: "position" }, { column: "subject_id" }]).pluck("subject_name");
}

async function listFeeds(db, user_id) {
  const rows = await db("cat_feeds").where({ user_id }).orderBy("fed_at", "asc").pluck("fed_at");
  return rows.map((d) => new Date(d).toISOString());
}

async function getCustomTimer(db, user_id) {
  const t = await db("custom_timers").where({ user_id }).first("study_time", "break_time");
  return t ? { focus: t.study_time, break: t.break_time } : null;
}

// keep only the switches the app still knows (older rows may hold removed ones)
const knownPreferences = (stored) =>
  Object.fromEntries(PREFERENCE_KEYS.map((key) => [key, typeof stored?.[key] === "boolean" ? stored[key] : DEFAULT_PREFERENCES[key]]));

// turn the settings row into the format the frontend uses
const toSettings = (s) => ({
  rhythm: s.rhythm,
  prefs: s.study_prefs || [],
  preferences: knownPreferences(s.preferences),
  themeId: s.theme_id,
  equipped: normalizeEquipped(s.equipped || {}),
  timezone: s.timezone,
  onboarded: s.onboarded,
});

// send everything the app needs after sign-in in one request (the queries run in parallel)
async function getState(user_id) {
  const [user, settings, subjects, customTimer, cat, sessions, feeds, progress] = await Promise.all([
    loadPublicUser(knex, user_id),
    knex("user_settings").where({ user_id }).first(),
    listSubjects(knex, user_id),
    getCustomTimer(knex, user_id),
    knex("cat").where({ user_id }).first("name", "fur"),
    activeSessions(knex, user_id),
    listFeeds(knex, user_id),
    readProgress(knex, user_id),
  ]);
  return {
    user,
    settings: toSettings(settings),
    subjects,
    customTimer,
    catName: cat ? cat.name : DEFAULT_CAT_NAME,
    catFur: cat ? cat.fur : DEFAULT_FUR,
    sessions,
    feeds,
    progress,
  };
}

// ---------- Profile and settings ----------

async function updateProfile(user_id, { name, major }) {
  const changes = {};
  if (name !== undefined) {
    const clean = cleanText(name);
    if (!NAME_RE.test(clean)) throw badRequest("invalid_name");
    changes.username = clean;
  }
  if (major !== undefined) {
    const clean = cleanText(major);
    if (clean.length > 60) throw badRequest("invalid_major");
    changes.major = clean;
  }
  if (Object.keys(changes).length) {
    await knex.transaction(async (trx) => {
      const [u] = await trx("users").where({ user_id }).update({ ...changes, updated_at: trx.fn.now() }).returning(["username", "email"]);
      await trx("user_log").insert({ user_id, username: u.username, name: u.username, email: u.email, operation: "profile", created_by: user_id });
    });
  }
  return loadPublicUser(knex, user_id);
}

// change only the settings that were sent, each one checked on its own
async function updateSettings(user_id, body) {
  return knex.transaction(async (trx) => {
    const current = await trx("user_settings").where({ user_id }).first().forUpdate();
    const changes = {};

    if (body.rhythm !== undefined) {
      if (!RHYTHMS.includes(body.rhythm)) throw badRequest("invalid_rhythm");
      changes.rhythm = body.rhythm;
    }

    if (body.prefs !== undefined) {
      if (!Array.isArray(body.prefs) || body.prefs.some((p) => !STUDY_PREFS.includes(p))) throw badRequest("invalid_prefs");
      changes.study_prefs = JSON.stringify([...new Set(body.prefs)]);
    }

    if (body.preferences !== undefined) {
      const p = body.preferences;
      if (!p || typeof p !== "object" || Array.isArray(p)) throw badRequest("invalid_preferences");
      // merge into the stored switches, so a request may send just one of them
      const merged = knownPreferences(current.preferences);
      for (const [key, value] of Object.entries(p)) {
        if (!PREFERENCE_KEYS.includes(key) || typeof value !== "boolean") throw badRequest("invalid_preferences");
        merged[key] = value;
      }
      changes.preferences = JSON.stringify(merged);
    }

    // read the progress once, only if the theme or the items need it
    const progress = body.themeId !== undefined || body.equipped !== undefined ? await readProgress(trx, user_id) : null;

    if (body.themeId !== undefined) {
      if (!ALL_THEMES.includes(body.themeId)) throw badRequest("invalid_theme");
      if (!progress.unlockedThemes.includes(body.themeId)) throw forbidden("theme_locked", "This theme is still locked");
      changes.theme_id = body.themeId;
    }

    if (body.equipped !== undefined) {
      body.equipped = normalizeEquipped(body.equipped); // an old, removed colour becomes the first one
      const error = equippedError(body.equipped, progress.studyMinutes);
      if (error) throw error === "item_locked" ? forbidden(error, "This item is still locked") : badRequest(error);
      changes.equipped = JSON.stringify(body.equipped);
    }

    if (body.timezone !== undefined) {
      if (!validTimezone(body.timezone)) throw badRequest("invalid_timezone");
      changes.timezone = body.timezone;
    }

    if (body.onboarded !== undefined) {
      if (typeof body.onboarded !== "boolean") throw badRequest("invalid_onboarded");
      changes.onboarded = body.onboarded;
    }

    if (Object.keys(changes).length) {
      await trx("user_settings").where({ user_id }).update({ ...changes, updated_at: trx.fn.now() });
    }
    return toSettings(await trx("user_settings").where({ user_id }).first());
  });
}

// ---------- Subjects and the custom timer ----------

// replace the subject list (the frontend always sends the whole list, in order)
async function setSubjects(user_id, subjects) {
  if (!Array.isArray(subjects) || subjects.length > 30) throw badRequest("invalid_subjects");
  const clean = subjects.map((s) => cleanText(s));
  if (clean.some((s) => !hasVisibleText(s) || s.length > SUBJECT_MAX_LENGTH)) throw badRequest("invalid_subject");
  if (new Set(clean).size !== clean.length) throw conflict("duplicate_subject", "The same subject is on the list twice");

  return knex.transaction(async (trx) => {
    // delete the removed subjects; their sessions keep the subject_name
    const existing = await trx("subjects").where({ user_id }).select("subject_id", "subject_name");
    const removed = existing.filter((s) => !clean.includes(s.subject_name)).map((s) => s.subject_id);
    if (removed.length) await trx("subjects").whereIn("subject_id", removed).del();

    // update the order of the kept ones and insert the new ones
    for (const [position, subject_name] of clean.entries()) {
      const row = existing.find((s) => s.subject_name === subject_name);
      if (row) await trx("subjects").where({ subject_id: row.subject_id }).update({ position });
      else await trx("subjects").insert({ user_id, subject_name, position });
    }

    // link the sessions of a re-added subject to it again
    await trx.raw(
      `UPDATE study_sessions ss SET subject_id = s.subject_id
         FROM subjects s
        WHERE ss.user_id = ? AND s.user_id = ss.user_id AND s.subject_name = ss.subject_name AND ss.subject_id IS NULL`,
      [user_id]
    );
    return listSubjects(trx, user_id);
  });
}

// save the custom timer (insert, or update if the user already has one)
async function setCustomTimer(user_id, { focus, break: rest }) {
  if (!inRange(focus, CUSTOM_LIMITS.focus) || !inRange(rest, CUSTOM_LIMITS.break)) throw badRequest("invalid_timer");
  await knex("custom_timers")
    .insert({ user_id, name: "Custom", study_time: focus, break_time: rest })
    .onConflict("user_id")
    .merge({ study_time: focus, break_time: rest, updated_at: knex.fn.now() });
  return getCustomTimer(knex, user_id);
}

// remove the custom timer; the sessions keep their data (timer_id becomes NULL)
// and the rhythm falls back to Pomodoro if it was "custom"
async function deleteCustomTimer(user_id) {
  await knex.transaction(async (trx) => {
    await trx("custom_timers").where({ user_id }).del();
    await trx("user_settings").where({ user_id, rhythm: "custom" }).update({ rhythm: "classic" });
  });
}

// ---------- The cat ----------

// rename the cat and/or change its fur colour (only an unlocked one); only the fields sent are changed
async function updateCat(user_id, { name, fur }) {
  const changes = {};
  if (name !== undefined) {
    const clean = cleanText(name);
    if (!hasVisibleText(clean) || clean.length > 20) throw badRequest("invalid_cat_name");
    changes.name = clean;
  }
  if (fur !== undefined) {
    if (!FURS.includes(fur)) throw badRequest("invalid_fur");
    if (!(await readProgress(knex, user_id)).unlockedFurs.includes(fur)) throw forbidden("fur_locked", "This fur colour is still locked");
    changes.fur = fur;
  }
  if (Object.keys(changes).length === 0) throw badRequest("validation");
  const [cat] = await knex("cat").where({ user_id }).update(changes).returning(["name", "fur"]);
  return { catName: cat.name, fur: cat.fur };
}

// feed the cat one fish, with the same rules as lib/feeding.js:
// there must be a fish in the pantry (earned - fed), at most FEEDS_PER_DAY per local day
async function feedCat(user_id) {
  return knex.transaction(async (trx) => {
    const cat = await trx("cat").where({ user_id }).first().forUpdate(); // lock: one feed at a time per user
    const { timezone } = await trx("user_settings").where({ user_id }).first("timezone");

    const earned = await fishEarned(trx, user_id);
    const feeds = await listFeeds(trx, user_id);

    if (earned - feeds.length <= 0) throw conflict("pantry_empty", "No fish in the pantry");
    const today = dayKey(new Date(), timezone);
    if (feeds.filter((f) => dayKey(f, timezone) === today).length >= FEEDS_PER_DAY) throw conflict("full_today", "The cat has eaten enough today");

    await trx("cat_feeds").insert({ cat_id: cat.cat_id, user_id });
    const progress = await syncProgress(trx, user_id); // a feed can earn a cat-care achievement
    return { feeds: await listFeeds(trx, user_id), progress };
  });
}

// ---------- Own account: password and deletion ----------

// check the current password; answer 403 and not 401, because the user IS signed in
// and a 401 would make the frontend sign them out (see lib/api.js)
async function checkPassword(db, user_id, password) {
  const user = await db("users").where({ user_id }).first("password");
  const ok = user ? await verifyPassword(String(password || ""), user.password) : false;
  if (!ok) throw forbidden("wrong_password", "The current password is wrong");
}

async function changePassword(user_id, { currentPassword, newPassword }) {
  if (!isStrongPassword(newPassword)) throw badRequest("weak_password");
  if (currentPassword === newPassword) throw badRequest("same_password", "The new password is the same as the old one");
  await checkPassword(knex, user_id, currentPassword);
  await knex.transaction(async (trx) => {
    const [u] = await trx("users")
      .where({ user_id })
      .update({ password: await hashPassword(newPassword), updated_at: trx.fn.now() })
      .returning(["username", "email"]);
    // never put the password or its hash into the log
    await trx("user_log").insert({ user_id, username: u.username, name: u.username, email: u.email, operation: "password", created_by: user_id });
  });
}

// delete the user's own account and, through ON DELETE CASCADE, all of their data
// (GDPR: right to erasure); needs the password again, and the last active admin
// cannot delete themselves (the app needs an admin)
async function deleteOwnAccount(user_id, { password }) {
  await checkPassword(knex, user_id, password);
  await knex.transaction(async (trx) => {
    const me = await trx("users").join("role", "users.role_id", "role.role_id").where("users.user_id", user_id).first("users.username", "users.email", "role.role_name");
    if (me.role_name === "admin") await ensureAnotherAdmin(trx, user_id);
    // keep the log entry after the deletion (user_id becomes NULL), with a name snapshot only
    await trx("user_log").insert({ user_id, username: me.username, name: me.username, email: me.email, operation: "delete_self", created_by: user_id });
    await trx("users").where({ user_id }).del();
  });
}

module.exports = { getState, updateProfile, updateSettings, setSubjects, setCustomTimer, deleteCustomTimer, updateCat, feedCat, changePassword, deleteOwnAccount };
