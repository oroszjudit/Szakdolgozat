// keep the progress in sync with the sessions: achievements, the treat balance,
// and what may still be worn or shown; called after every change to a user's
// sessions, inside the same transaction
//
// deleting sessions can take an achievement back (same as on the frontend),
// which can lock a theme or an item again: those fall back to the default
const { earnedAchievements, unlockedThemes, unlockedFurs, equippedError, normalizeEquipped, fishFromSessions, DEFAULT_THEME_ID } = require("./catalog");

// turn a database row into the session format the frontend uses
const toSession = (row) => ({
  id: row.session_id,
  subject: row.subject_name,
  seconds: row.study_time,
  mode: row.mode,
  endedAt: new Date(row.completed_at).toISOString(),
});

// load the user's non-deleted sessions, oldest first
async function activeSessions(db, user_id) {
  const rows = await db("study_sessions")
    .where({ user_id })
    .whereNull("deleted_at")
    .orderBy("completed_at", "asc")
    .select("session_id", "subject_name", "study_time", "mode", "completed_at");
  return rows.map(toSession);
}

// count the minutes studied in total (items unlock by this)
const studyMinutesOf = (sessions) => Math.floor(sessions.reduce((sum, s) => sum + s.seconds, 0) / 60);

// drop worn items the study time no longer covers (e.g. after deleting sessions)
function affordableEquipped(equipped, studyMinutes) {
  const result = {};
  for (const [slot, entry] of Object.entries(normalizeEquipped(equipped) || {})) {
    if (!equippedError({ [slot]: entry }, studyMinutes)) result[slot] = entry;
  }
  return result;
}

// load the times the cat was fed, oldest first
const feedTimes = (db, user_id) => db("cat_feeds").where({ user_id }).orderBy("fed_at", "asc").pluck("fed_at");

// recompute everything from the sessions (and the feeds) and save what changed;
// return { achievements, newlyUnlocked, unlockedThemes, treats, themeId, equipped }
async function syncProgress(trx, user_id) {
  const settings = await trx("user_settings").where({ user_id }).first().forUpdate(); // lock: one sync at a time per user
  const sessions = await activeSessions(trx, user_id);

  // --- achievements: add the new ones, remove the lost ones, log both ---
  const earned = earnedAchievements(sessions, settings.timezone, await feedTimes(trx, user_id));
  const stored = await trx("achievements").where({ user_id }).select("achievement_id", "achievement_key");
  const storedKeys = stored.map((a) => a.achievement_key);

  const newlyUnlocked = earned.filter((key) => !storedKeys.includes(key));
  const lost = stored.filter((a) => !earned.includes(a.achievement_key));

  for (const key of newlyUnlocked) {
    const [{ achievement_id }] = await trx("achievements").insert({ user_id, achievement_key: key }).returning("achievement_id");
    await trx("achievement_logs").insert({ achievement_id, user_id, achievement_key: key, event_type: "unlocked" });
  }
  for (const a of lost) {
    await trx("achievement_logs").insert({ achievement_id: a.achievement_id, user_id, achievement_key: a.achievement_key, event_type: "revoked" });
    await trx("achievements").where({ achievement_id: a.achievement_id }).del();
  }

  // --- treats (fish): store the new balance and log the difference ---
  const treats = fishFromSessions(sessions, settings.timezone);
  const reward = await trx("rewards").where({ user_id, reward_type: "treat" }).first().forUpdate();
  if (!reward) {
    const [{ reward_id }] = await trx("rewards").insert({ user_id, reward_type: "treat", quantity: treats }).returning("reward_id");
    if (treats) await trx("reward_logs").insert({ reward_id, user_id, reward_type: "treat", quantity: treats });
  } else if (reward.quantity !== treats) {
    await trx("rewards").where({ reward_id: reward.reward_id }).update({ quantity: treats, unlocked_at: trx.fn.now() });
    await trx("reward_logs").insert({ reward_id: reward.reward_id, user_id, reward_type: "treat", quantity: treats - reward.quantity });
  }

  // --- theme and items: reset whatever is no longer unlocked ---
  const themes = unlockedThemes(earned);
  const themeId = themes.includes(settings.theme_id) ? settings.theme_id : DEFAULT_THEME_ID;
  const equipped = affordableEquipped(settings.equipped, studyMinutesOf(sessions));
  const equippedChanged = JSON.stringify(equipped) !== JSON.stringify(settings.equipped || {});
  if (themeId !== settings.theme_id || equippedChanged) {
    await trx("user_settings").where({ user_id }).update({ theme_id: themeId, equipped: JSON.stringify(equipped), updated_at: trx.fn.now() });
  }

  return { achievements: earned, newlyUnlocked, unlockedThemes: themes, treats, themeId, equipped };
}

// count the fish earned so far, straight from the sessions (always up to date)
async function fishEarned(db, user_id) {
  const settings = await db("user_settings").where({ user_id }).first("timezone");
  return fishFromSessions(await activeSessions(db, user_id), settings?.timezone);
}

// read the progress without writing anything (for the initial state and for checks)
async function readProgress(db, user_id) {
  const achievements = await db("achievements").where({ user_id }).pluck("achievement_key");
  const [{ seconds }] = await db("study_sessions").where({ user_id }).whereNull("deleted_at").sum({ seconds: "study_time" });
  return {
    achievements,
    unlockedThemes: unlockedThemes(achievements),
    unlockedFurs: unlockedFurs(achievements),
    treats: await fishEarned(db, user_id),
    studyMinutes: Math.floor(Number(seconds || 0) / 60),
  };
}

module.exports = { syncProgress, readProgress, fishEarned, activeSessions, toSession };
