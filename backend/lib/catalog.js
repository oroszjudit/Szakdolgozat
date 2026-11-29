// keep the game rules the server enforces in one place; they mirror the frontend files:
//  - achievements + theme rewards: src/components/sanctuary/achievements.js
//  - items:                        src/components/sanctuary/items.js
//  - timers:                       src/components/timer/timerModes.js
//  - feeding:                      src/lib/feeding.js
// if you change a rule there, change it here too
const { dayStreak, dayKey, previousDayKey, isWeekendKey, localParts } = require("./time");

const HOUR = 3600;

// ---------- Defaults for a new account ----------

const DEFAULT_SUBJECTS = ["Mathematics", "Computer Science", "Statistics"];
const DEFAULT_CAT_NAME = "Kuglóf";
const DEFAULT_PREFERENCES = { late: true, long: true, quiet: false, chime: true, purr: true, notify: false };
const DEFAULT_THEME_ID = "neon";

// ---------- Input rules ----------

// accept 2–30 characters: letters (any language), numbers, spaces and hyphens, with at least
// one letter or number, so a name of only spaces or hyphens is refused (same check in lib/validation.js)
const NAME_RE = /^(?=.*[\p{L}\p{N}])[\p{L}\p{N} -]{2,30}$/u;

// drop invisible characters (zero-width spaces, BOM) and trim the white space around the text
const cleanText = (value) => String(value ?? "").replace(/[\u200B-\u200D\u2060\uFEFF]/g, "").trim();

// tell whether the text has at least one visible character (letter, number, punctuation or symbol)
const hasVisibleText = (value) => /[\p{L}\p{N}\p{P}\p{S}]/u.test(value);
const SUBJECT_MAX_LENGTH = 40;

// ---------- Timers ----------

const RHYTHMS = ["classic", "focused", "deep", "flow", "custom"];
const STUDY_PREFS = ["deep", "burst", "night", "morning"];
const PREFERENCE_KEYS = Object.keys(DEFAULT_PREFERENCES);
const MODE_NAMES = ["Pomodoro", "Focused", "Deep Session", "Flow", "Custom"];
const CUSTOM_LIMITS = { focus: { min: 5, max: 180 }, break: { min: 1, max: 60 } };
const MIN_SESSION_SECONDS = 60;
const MAX_SESSION_SECONDS = 12 * HOUR; // reject longer sittings, that is surely a forgotten timer
const EDIT_MINUTES = { min: 1, max: 300 }; // same limits as EditSessionModal

// ---------- Fish (treats) and feeding ----------

// earn fish by focus TIME: 25 minutes = 1 fish, at the weekend 20 minutes
// (a session counts by the local day it ended), leftovers add up across sessions;
// to mix both rates, count time in units: a fish is 6000 units,
// a weekday second 4 units, a weekend second 5 units
const FISH_SECONDS = 25 * 60;
const WEEKEND_FISH_SECONDS = 20 * 60;
const FISH_UNITS = 6000;
const isWeekendAt = (date, tz) => [0, 6].includes(localParts(date, tz).weekday);
const unitsOf = (session, tz) => Number(session.seconds) * (isWeekendAt(session.endedAt, tz) ? FISH_UNITS / WEEKEND_FISH_SECONDS : FISH_UNITS / FISH_SECONDS);

// count all fish earned with these sessions ({ seconds, endedAt })
const fishFromSessions = (sessions, tz) => Math.floor(sessions.reduce((sum, s) => sum + unitsOf(s, tz), 0) / FISH_UNITS);

const FEEDS_PER_DAY = 5; // allow at most this many a day; one fish fills 20%, so 5 fill the cat up

// count only sessions of 5+ minutes for achievements (no farming with 1-minute sessions)
const ACHIEVEMENT_MIN_SECONDS = 5 * 60;

// ---------- Achievements ----------
// each check gets the sessions ({ subject, seconds, endedAt }) and the user's time zone

const subjectCount = (s) => new Set(s.map((x) => x.subject)).size;
const total = (s) => s.reduce((sum, x) => sum + x.seconds, 0);
const streak = (s, tz) => dayStreak(s.map((x) => x.endedAt), tz);
const hourOf = (x, tz) => localParts(x.endedAt, tz).hour;
const DAY_MS = 24 * HOUR * 1000;

// find `count` sessions of the same subject within any 24 hours ("Sprint", same as achievements.js)
function sameSubjectSprint(sessions, count = 10) {
  const bySubject = {};
  for (const s of sessions) (bySubject[s.subject] ||= []).push(new Date(s.endedAt).getTime());
  return Object.values(bySubject).some((times) => {
    times.sort((a, b) => a - b);
    // slide a window over the sorted times: first and last of `count` sessions at most a day apart
    for (let i = 0; i + count - 1 < times.length; i++) if (times[i + count - 1] - times[i] <= DAY_MS) return true;
    return false;
  });
}

// every achievement unlocks a theme (`reward` is a theme id)
const ACHIEVEMENTS = [
  { id: "first-bond", reward: "fig", check: (s) => s.length >= 1 },
  { id: "warming-up", reward: "pistachio", check: (s) => s.length >= 10 },
  { id: "streak-3", reward: "bunny", check: (s, tz) => streak(s, tz) >= 3 },
  { id: "night-owl", reward: "afterglow", check: (s, tz) => s.some((x) => hourOf(x, tz) >= 23 || hourOf(x, tz) < 4) },
  { id: "early-bird", reward: "dream", check: (s, tz) => s.some((x) => hourOf(x, tz) >= 4 && hourOf(x, tz) < 8) },
  { id: "weekend-scholar", reward: "blush", check: (s, tz) => s.some((x) => isWeekendAt(x.endedAt, tz)) },
  { id: "polymath", reward: "leopard", check: (s) => subjectCount(s) >= 3 },
  { id: "deep-diver", reward: "nightsky", check: (s) => s.some((x) => x.seconds >= 50 * 60) },
  { id: "ten-hours", reward: "cherry", check: (s) => total(s) >= 10 * HOUR },
  { id: "steady-paws", reward: "coconut", check: (s, tz) => streak(s, tz) >= 30 },
  { id: "thesis-sprint", reward: "orchid", check: (s) => sameSubjectSprint(s, 10) },
  { id: "week-warrior", reward: "frost", check: (s, tz) => streak(s, tz) >= 7 },
  { id: "marathon", reward: "candle", check: (s) => s.some((x) => x.seconds >= 90 * 60) },
  { id: "thirty-hours", reward: "ilvaite", check: (s) => total(s) >= 30 * HOUR },
  { id: "fifty", reward: "guava", check: (s) => s.length >= 50 },
  { id: "fortnight", reward: "navy", check: (s, tz) => streak(s, tz) >= 14 },
  { id: "seventy-five", reward: "amber", check: (s) => s.length >= 75 },
  { id: "hundred-club", reward: "koi", check: (s) => s.length >= 100 },
];

const ACHIEVEMENT_COUNT = ACHIEVEMENTS.length;

// ---------- Cat care: fur colours ----------
// caring for the cat (feeding it) earns achievements too; each one unlocks a fur colour
// (`fur`); the checks get the feed times (same rules as furs.js on the frontend)

const FURS = ["black", "grey", "ginger", "taupe", "cream", "silver", "white", "tabby", "siamese", "socks", "brown"];
const DEFAULT_FUR = "black";

// count the most days in a row with a feed (unlike the study streak, a missed weekend day breaks it)
function longestFeedRun(feeds, tz) {
  const days = new Set(feeds.map((f) => dayKey(f, tz)));
  let longest = 0;
  for (const key of days) {
    if (days.has(previousDayKey(key))) continue; // count each run from its first day only
    let run = 0;
    for (let d = key; days.has(d); d = nextDayKey(d)) run++;
    longest = Math.max(longest, run);
  }
  return longest;
}
function nextDayKey(key) {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
const feedDays = (feeds, tz) => new Set(feeds.map((f) => dayKey(f, tz))).size;

// count the Saturdays and Sundays with a feed
const weekendFeedDays = (feeds, tz) => new Set(feeds.map((f) => dayKey(f, tz)).filter(isWeekendKey)).size;

// count the days with at least `times` feeds
function daysFedAtLeast(feeds, tz, times) {
  const perDay = {};
  for (const f of feeds) perDay[dayKey(f, tz)] = (perDay[dayKey(f, tz)] || 0) + 1;
  return Object.values(perDay).filter((count) => count >= times).length;
}

const CARE_ACHIEVEMENTS = [
  { id: "first-bite", fur: "grey", check: (feeds) => feeds.length >= 10 },
  { id: "caring-owner", fur: "ginger", check: (feeds, tz) => longestFeedRun(feeds, tz) >= 7 },
  { id: "well-fed", fur: "taupe", check: (feeds) => feeds.length >= 50 },
  { id: "devoted", fur: "silver", check: (feeds, tz) => longestFeedRun(feeds, tz) >= 14 },
  { id: "loyal-friend", fur: "brown", check: (feeds, tz) => feedDays(feeds, tz) >= 30 },
  { id: "hundred-fish", fur: "cream", check: (feeds) => feeds.length >= 100 },
  { id: "month-of-care", fur: "white", check: (feeds, tz) => longestFeedRun(feeds, tz) >= 30 },
  { id: "cat-whisperer", fur: "tabby", check: (feeds) => feeds.length >= 150 },
  { id: "daily-routine", fur: "siamese", check: (feeds, tz) => daysFedAtLeast(feeds, tz, 3) >= 25 },
  { id: "weekend-carer", fur: "socks", check: (feeds, tz) => weekendFeedDays(feeds, tz) >= 8 },
];

// list the fur colours the user may choose: the default plus the rewards of their care achievements
function unlockedFurs(achievementKeys) {
  return [DEFAULT_FUR, ...CARE_ACHIEVEMENTS.filter((a) => achievementKeys.includes(a.id)).map((a) => a.fur)];
}

// ---------- Themes ----------

const FREE_THEMES = ["neon", "sze", "bloom", "melon"]; // melon: the soft theme (softThemes.js)
const ALL_THEMES = [...FREE_THEMES, ...ACHIEVEMENTS.map((a) => a.reward)];

// list the ids of every achievement the sessions (study) and the feeds (cat care) earn
function earnedAchievements(sessions, tz, feeds = []) {
  const counted = sessions.filter((s) => s.seconds >= ACHIEVEMENT_MIN_SECONDS);
  const study = ACHIEVEMENTS.filter((a) => a.check(counted, tz)).map((a) => a.id);
  const care = CARE_ACHIEVEMENTS.filter((a) => a.check(feeds, tz)).map((a) => a.id);
  return [...study, ...care];
}

// list the theme ids the user may choose: the free ones plus the rewards of their achievements
function unlockedThemes(achievementKeys) {
  const rewards = ACHIEVEMENTS.filter((a) => achievementKeys.includes(a.id)).map((a) => a.reward);
  return [...FREE_THEMES, ...rewards];
}

// ---------- Items ----------
// costs are minutes of focus studied in total (4 hours … 80 hours), not fish

const ITEM_SLOTS = ["hair", "head", "neck", "ears"]; // hair: the bow, so it can be worn with the others
const ITEM_COLORS = ["black", "white", "grey", "yellow", "rose", "burgundy", "blue", "green", "purple", "brown"]; // the same colours for every item (items.js)
const ITEMS = [
  { id: "bow", slot: "hair", cost: 240, colors: ITEM_COLORS },
  { id: "ear-piercing", slot: "ears", cost: 480, colors: ITEM_COLORS },
  { id: "headband", slot: "head", cost: 600, colors: ITEM_COLORS },
  { id: "flower-headband", slot: "head", cost: 900, colors: ITEM_COLORS },
  { id: "tie", slot: "neck", cost: 1200, colors: ITEM_COLORS },
  { id: "double-ear-piercing", slot: "ears", cost: 1800, colors: ITEM_COLORS },
  { id: "pearl-necklace", slot: "neck", cost: 3600, colors: ITEM_COLORS },
  { id: "flower-crown", slot: "head", cost: 4800, colors: ITEM_COLORS },
];

// bring an equipped map saved earlier up to date, so the items stay wearable:
// - a colour that no longer exists (the palette changed) becomes the first one
// - an item filed under an old slot (the bow used to be a neck item) moves to its own slot
function normalizeEquipped(equipped) {
  if (!equipped || typeof equipped !== "object" || Array.isArray(equipped)) return equipped;
  return Object.fromEntries(
    Object.entries(equipped).map(([slot, entry]) => {
      if (!entry || typeof entry !== "object") return [slot, entry];
      const item = ITEMS.find((i) => i.id === entry.id);
      const color = ITEM_COLORS.includes(entry.color) ? entry.color : ITEM_COLORS[0];
      return [item ? item.slot : slot, { ...entry, color }];
    }),
  );
}

// check an equipped map ({ neck: { id, color } }) against the catalogue and the minutes studied;
// return an error code, or null if everything is wearable
function equippedError(equipped, studyMinutes) {
  if (!equipped || typeof equipped !== "object" || Array.isArray(equipped)) return "invalid_equipped";
  for (const [slot, entry] of Object.entries(equipped)) {
    if (!ITEM_SLOTS.includes(slot)) return "invalid_slot";
    const item = ITEMS.find((i) => i.id === entry?.id);
    if (!item || item.slot !== slot) return "invalid_item";
    if (!item.colors.includes(entry.color)) return "invalid_color";
    if (studyMinutes < item.cost) return "item_locked";
  }
  return null;
}

module.exports = {
  DEFAULT_SUBJECTS,
  DEFAULT_CAT_NAME,
  DEFAULT_PREFERENCES,
  DEFAULT_THEME_ID,
  NAME_RE,
  cleanText,
  hasVisibleText,
  SUBJECT_MAX_LENGTH,
  RHYTHMS,
  STUDY_PREFS,
  PREFERENCE_KEYS,
  MODE_NAMES,
  CUSTOM_LIMITS,
  MIN_SESSION_SECONDS,
  MAX_SESSION_SECONDS,
  EDIT_MINUTES,
  FEEDS_PER_DAY,
  fishFromSessions,
  ACHIEVEMENT_COUNT,
  ALL_THEMES,
  FURS,
  DEFAULT_FUR,
  CARE_ACHIEVEMENTS,
  unlockedFurs,
  longestFeedRun,
  earnedAchievements,
  unlockedThemes,
  equippedError,
  normalizeEquipped,
};
