// save, fix, delete and restore the signed-in user's study sessions;
// every change re-checks achievements and treats (lib/progress.js) in the
// same transaction, and goes into study_logs
const knex = require("../db");
const { syncProgress, toSession } = require("../lib/progress");
const { badRequest, notFound } = require("../lib/errors");
const { MODE_NAMES, MIN_SESSION_SECONDS, MAX_SESSION_SECONDS, EDIT_MINUTES, SUBJECT_MAX_LENGTH, cleanText, hasVisibleText } = require("../lib/catalog");

const SESSION_COLUMNS = ["session_id", "subject_name", "study_time", "mode", "completed_at"];

function cleanSubject(subject) {
  const clean = cleanText(subject);
  if (!hasVisibleText(clean) || clean.length > SUBJECT_MAX_LENGTH) throw badRequest("invalid_subject");
  return clean;
}

// link the session to the subject list, or to nothing (e.g. "General" is not on the list)
async function subjectIdFor(trx, user_id, subject_name) {
  const row = await trx("subjects").where({ user_id, subject_name }).first("subject_id");
  return row ? row.subject_id : null;
}

// find one of the user's own sessions and lock it for the change; 404 if it is someone else's
async function findOwn(trx, user_id, session_id, { deleted = false } = {}) {
  const query = trx("study_sessions").where({ session_id, user_id });
  if (deleted) query.whereNotNull("deleted_at");
  else query.whereNull("deleted_at");
  const row = await query.first().forUpdate();
  if (!row) throw notFound("session_not_found", "No such session");
  return row;
}

// save a finished session; the end time is the server's clock, so it cannot be backdated
async function createSession(user_id, { subject, seconds, mode, breakMinutes }) {
  const subject_name = cleanSubject(subject);
  if (!Number.isInteger(seconds) || seconds < MIN_SESSION_SECONDS || seconds > MAX_SESSION_SECONDS) throw badRequest("invalid_seconds");
  if (!MODE_NAMES.includes(mode)) throw badRequest("invalid_mode");
  if (breakMinutes != null && (!Number.isInteger(breakMinutes) || breakMinutes < 0 || breakMinutes > 60)) {
    throw badRequest("invalid_break");
  }

  return knex.transaction(async (trx) => {
    const timer = mode === "Custom" ? await trx("custom_timers").where({ user_id }).first("timer_id") : null;
    const [row] = await trx("study_sessions")
      .insert({
        user_id,
        subject_id: await subjectIdFor(trx, user_id, subject_name),
        subject_name,
        timer_id: timer ? timer.timer_id : null,
        mode,
        study_time: seconds,
        break_time: breakMinutes ?? null,
      })
      .returning(SESSION_COLUMNS);
    await trx("study_logs").insert({ session_id: row.session_id, user_id, event_type: "created", details: JSON.stringify({ subject: subject_name, seconds, mode }) });
    return { session: toSession(row), progress: await syncProgress(trx, user_id) };
  });
}

// fix the subject and/or the length (EditSessionModal)
async function updateSession(user_id, session_id, { subject, seconds }) {
  return knex.transaction(async (trx) => {
    const current = await findOwn(trx, user_id, session_id);
    const changes = {};

    if (subject !== undefined) {
      changes.subject_name = cleanSubject(subject);
      changes.subject_id = await subjectIdFor(trx, user_id, changes.subject_name);
    }
    if (seconds !== undefined && seconds !== current.study_time) {
      if (!Number.isInteger(seconds) || seconds < EDIT_MINUTES.min * 60 || seconds > EDIT_MINUTES.max * 60) throw badRequest("invalid_seconds");
      changes.study_time = seconds;
    }
    if (!Object.keys(changes).length) {
      return { session: toSession(current), progress: await syncProgress(trx, user_id) };
    }

    const [row] = await trx("study_sessions").where({ session_id: current.session_id }).update(changes).returning(SESSION_COLUMNS);
    // log the values before and after, so the change can be followed later
    await trx("study_logs").insert({
      session_id: row.session_id,
      user_id,
      event_type: "updated",
      details: JSON.stringify({
        before: { subject: current.subject_name, seconds: current.study_time },
        after: { subject: row.subject_name, seconds: row.study_time },
      }),
    });
    return { session: toSession(row), progress: await syncProgress(trx, user_id) };
  });
}

// soft delete: only mark the row, so the toast's "Undo" can bring it back
async function deleteSession(user_id, session_id) {
  return knex.transaction(async (trx) => {
    const current = await findOwn(trx, user_id, session_id);
    await trx("study_sessions").where({ session_id: current.session_id }).update({ deleted_at: trx.fn.now() });
    await trx("study_logs").insert({ session_id: current.session_id, user_id, event_type: "deleted" });
    return { progress: await syncProgress(trx, user_id) };
  });
}

// undo a delete
async function restoreSession(user_id, session_id) {
  return knex.transaction(async (trx) => {
    const current = await findOwn(trx, user_id, session_id, { deleted: true });
    const [row] = await trx("study_sessions").where({ session_id: current.session_id }).update({ deleted_at: null }).returning(SESSION_COLUMNS);
    await trx("study_logs").insert({ session_id: row.session_id, user_id, event_type: "restored" });
    return { session: toSession(row), progress: await syncProgress(trx, user_id) };
  });
}

module.exports = { createSession, updateSession, deleteSession, restoreSession };
