// test the calendar helpers: local days in a time zone and the weekday streak
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { safeTz, validTimezone, localParts, dayKey, previousDayKey, isWeekendKey, dayStreak, DEFAULT_TIMEZONE } = require("../lib/time");

test("validTimezone accepts real zones and rejects anything else", () => {
  assert.equal(validTimezone("Europe/Budapest"), true);
  assert.equal(validTimezone("America/New_York"), true);
  assert.equal(validTimezone("Mars/Olympus"), false);
  assert.equal(validTimezone(""), false);
  assert.equal(validTimezone(42), false);
});

test("safeTz falls back to the default zone", () => {
  assert.equal(safeTz("Asia/Tokyo"), "Asia/Tokyo");
  assert.equal(safeTz("nonsense"), DEFAULT_TIMEZONE);
  assert.equal(safeTz(undefined), DEFAULT_TIMEZONE);
});

test("localParts and dayKey use the user's own clock", () => {
  // 23:30 UTC on 1 Nov is already 2 Nov 00:30 in Budapest (UTC+1)
  const date = "2026-11-01T23:30:00Z";
  assert.equal(dayKey(date, "Europe/Budapest"), "2026-11-02");
  assert.equal(dayKey(date, "UTC"), "2026-11-01");
  assert.equal(localParts(date, "Europe/Budapest").hour, 0);
  assert.equal(localParts("2026-11-16T10:00:00Z", "UTC").weekday, 1); // Monday
});

test("previousDayKey steps back over month and year ends", () => {
  assert.equal(previousDayKey("2026-03-01"), "2026-02-28");
  assert.equal(previousDayKey("2026-01-01"), "2025-12-31");
});

test("isWeekendKey knows Saturday and Sunday", () => {
  assert.equal(isWeekendKey("2026-11-14"), true); // Saturday
  assert.equal(isWeekendKey("2026-11-15"), true); // Sunday
  assert.equal(isWeekendKey("2026-11-16"), false); // Monday
});

test("dayStreak counts days in a row back from today", () => {
  const now = new Date("2026-11-19T18:00:00Z"); // Thursday
  const days = ["2026-11-17T10:00:00Z", "2026-11-18T10:00:00Z", "2026-11-19T10:00:00Z"];
  assert.equal(dayStreak(days, "UTC", now), 3);
});

test("dayStreak starts from yesterday when today has no session yet", () => {
  const now = new Date("2026-11-19T08:00:00Z");
  assert.equal(dayStreak(["2026-11-17T10:00:00Z", "2026-11-18T10:00:00Z"], "UTC", now), 2);
});

test("a missed weekday ends the streak", () => {
  const now = new Date("2026-11-19T18:00:00Z"); // Thursday, Wednesday missed
  assert.equal(dayStreak(["2026-11-17T10:00:00Z", "2026-11-19T10:00:00Z"], "UTC", now), 1);
});

test("a free weekend neither breaks nor adds to the streak", () => {
  const now = new Date("2026-11-16T18:00:00Z"); // Monday
  // Thursday, Friday, (no Saturday, no Sunday), Monday
  assert.equal(dayStreak(["2026-11-12T10:00:00Z", "2026-11-13T10:00:00Z", "2026-11-16T10:00:00Z"], "UTC", now), 3);
});

test("studying at the weekend adds to the streak", () => {
  const now = new Date("2026-11-16T18:00:00Z"); // Monday
  assert.equal(dayStreak(["2026-11-13T10:00:00Z", "2026-11-14T10:00:00Z", "2026-11-16T10:00:00Z"], "UTC", now), 3);
});
