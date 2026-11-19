// test the game rules the server enforces: fish, achievements, themes, items
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { fishFromSessions, earnedAchievements, unlockedThemes, equippedError, ALL_THEMES, ACHIEVEMENT_COUNT, NAME_RE } = require("../lib/catalog");

const TZ = "UTC";
const MONDAY = "2026-11-16T12:00:00Z";
const SATURDAY = "2026-11-14T12:00:00Z";
const session = (minutes, endedAt = MONDAY, subject = "Thesis") => ({ subject, seconds: minutes * 60, endedAt });

test("25 weekday minutes give one fish", () => {
  assert.equal(fishFromSessions([session(25)], TZ), 1);
  assert.equal(fishFromSessions([session(24)], TZ), 0);
  assert.equal(fishFromSessions([session(50)], TZ), 2);
});

test("15 weekend minutes give one fish", () => {
  assert.equal(fishFromSessions([session(15, SATURDAY)], TZ), 1);
  assert.equal(fishFromSessions([session(14, SATURDAY)], TZ), 0);
});

test("leftover minutes add up across sessions and across the two rates", () => {
  assert.equal(fishFromSessions([session(15), session(10)], TZ), 1); // 15 + 10 weekday minutes
  // 12.5 weekday minutes = half a fish, 7.5 weekend minutes = the other half
  assert.equal(fishFromSessions([{ ...session(0), seconds: 750 }, { ...session(0, SATURDAY), seconds: 450 }], TZ), 1);
});

test("only sessions of 5+ minutes count for achievements", () => {
  assert.deepEqual(earnedAchievements([session(4)], TZ), []);
  assert.ok(earnedAchievements([session(5)], TZ).includes("first-bond"));
});

test("session-count achievements unlock at their numbers", () => {
  const many = n => Array.from({ length: n }, () => session(5));
  assert.ok(!earnedAchievements(many(9), TZ).includes("warming-up"));
  assert.ok(earnedAchievements(many(10), TZ).includes("warming-up"));
  assert.ok(earnedAchievements(many(50), TZ).includes("fifty"));
  assert.ok(!earnedAchievements(many(50), TZ).includes("seventy-five"));
});

test("time achievements: 10 and 30 hours in total", () => {
  assert.ok(earnedAchievements([session(600)], TZ).includes("ten-hours"));
  assert.ok(!earnedAchievements([session(599)], TZ).includes("ten-hours"));
  assert.ok(earnedAchievements([session(1800)], TZ).includes("thirty-hours"));
});

test("night owl and early bird use the user's local hour", () => {
  // 22:30 UTC is 23:30 in Budapest
  assert.ok(earnedAchievements([session(30, "2026-11-16T22:30:00Z")], "Europe/Budapest").includes("night-owl"));
  assert.ok(!earnedAchievements([session(30, "2026-11-16T22:30:00Z")], "UTC").includes("night-owl"));
  assert.ok(earnedAchievements([session(30, "2026-11-16T05:00:00Z")], TZ).includes("early-bird"));
});

test("sprint: 10 sessions of one subject within 24 hours", () => {
  const start = Date.parse(MONDAY);
  const sprint = Array.from({ length: 10 }, (_, i) => session(5, new Date(start + i * 3600e3).toISOString()));
  assert.ok(earnedAchievements(sprint, TZ).includes("thesis-sprint"));
  const spread = Array.from({ length: 10 }, (_, i) => session(5, new Date(start + i * 3 * 3600e3).toISOString())); // 27 hours
  assert.ok(!earnedAchievements(spread, TZ).includes("thesis-sprint"));
});

test("every achievement unlocks exactly one theme on top of the free ones", () => {
  assert.equal(ALL_THEMES.length, 4 + ACHIEVEMENT_COUNT);
  assert.deepEqual(unlockedThemes([]), ["neon", "sze", "bloom", "melon"]);
  assert.ok(unlockedThemes(["first-bond"]).includes("fig"));
});

test("equippedError checks slot, item, colour and the study time", () => {
  assert.equal(equippedError({}, 0), null);
  assert.equal(equippedError({ hair: { id: "bow", color: "rose" } }, 240), null);
  assert.equal(equippedError({ hair: { id: "bow", color: "rose" } }, 239), "item_locked");
  assert.equal(equippedError({ hair: { id: "bow", color: "olive" } }, 999), "invalid_color");
  assert.equal(equippedError({ head: { id: "bow", color: "rose" } }, 999), "invalid_item");
  assert.equal(equippedError({ tail: { id: "bow", color: "rose" } }, 999), "invalid_slot");
  assert.equal(equippedError([], 999), "invalid_equipped");
});

test("NAME_RE: 2–30 letters, numbers, spaces, hyphens, any language", () => {
  assert.ok(NAME_RE.test("Orosz Judit"));
  assert.ok(NAME_RE.test("Ősz-Ágnes 2"));
  assert.ok(!NAME_RE.test("A"));
  assert.ok(!NAME_RE.test("<script>"));
  assert.ok(!NAME_RE.test("x".repeat(31)));
});

test("feeding the cat earns the fur colours", () => {
  const { CARE_ACHIEVEMENTS, unlockedFurs, longestFeedRun } = require("../lib/catalog");
  const day = (d) => new Date(Date.UTC(2026, 10, d, 10)).toISOString();
  const tz = "Europe/Budapest";
  // 7 days in a row, then a gap, then 2 more days
  const run = [1, 2, 3, 4, 5, 6, 7, 9, 10].map(day);
  assert.equal(longestFeedRun(run, tz), 7);
  assert.equal(longestFeedRun([day(1), day(3)], tz), 1);

  const earned = (feeds) => CARE_ACHIEVEMENTS.filter((a) => a.check(feeds, tz)).map((a) => a.id);
  assert.deepEqual(earned(run), ["caring-owner"]);
  assert.deepEqual(earned(Array.from({ length: 10 }, () => day(1))), ["first-bite"]);
  assert.deepEqual(unlockedFurs(["first-bite", "fifty"]), ["black", "grey"]);
});

test("an equipped map saved earlier is brought up to date", () => {
  const { normalizeEquipped } = require("../lib/catalog");
  // the bow used to be a neck item, and lime is no longer a colour
  assert.deepEqual(normalizeEquipped({ neck: { id: "bow", color: "lime" } }), { hair: { id: "bow", color: "black" } });
  assert.deepEqual(normalizeEquipped({ neck: { id: "tie", color: "blue" } }), { neck: { id: "tie", color: "blue" } });
});
