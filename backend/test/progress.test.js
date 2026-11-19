// test that a database row becomes the session format the frontend uses
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { toSession } = require("../lib/progress");

test("toSession renames the columns and gives an ISO end time", () => {
  const row = { session_id: 7, subject_name: "Thesis", study_time: 1500, mode: "Pomodoro", completed_at: new Date("2026-11-16T10:00:00Z") };
  assert.deepEqual(toSession(row), { id: 7, subject: "Thesis", seconds: 1500, mode: "Pomodoro", endedAt: "2026-11-16T10:00:00.000Z" });
});
