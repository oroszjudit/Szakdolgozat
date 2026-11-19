// count the fish (treats) and the feeding of the companion
//
// earn fish by focus TIME, not by the number of sessions: every 25 minutes
// of focus is one fish (one Pomodoro round), and at the weekend (Saturday,
// Sunday) every 15 minutes, as a bonus for studying on a rest day;
// leftover minutes add up across sessions, so 15 + 10 minutes is a fish too,
// and many tiny sessions are worth no more than one long one; a session
// counts by the day it ended (same rule on the server: backend/lib/catalog.js)
//
// count time in "units", so weekday and weekend minutes can add up:
// one fish is 4500 units, a weekday second is 3 units (4500 / 3 = 25 min),
// a weekend second 5 units (4500 / 5 = 15 min)
//
// - earned: all fish ever earned
// - pantry: fish earned but not fed yet (earned - feeds)
//
// fullness (0–100) is one of the two meters behind the mood (lib/mood.js):
// it runs down over about a day, and every fish fills it up by 20;
// a feed is stored as a timestamp, so fullness is always computed, never stored

import { isWeekendDay } from './stats';

export const FISH_SECONDS = 25 * 60; // on weekdays
export const WEEKEND_FISH_SECONDS = 15 * 60;
export const FISH_UNITS = 4500;
export const FEEDS_PER_DAY = 5; // at most this many a day
export const FISH_FULLNESS = 20; // one fish fills this much (5 a day fill it up)
const EMPTY_AFTER_HOURS = 24; // from full to empty without food
const DRAIN_PER_HOUR = 100 / EMPTY_AFTER_HOURS;
const HOUR = 36e5;

// tell how many units one second of focus is worth at that moment
export const unitsPerSecond = (date = new Date()) => (isWeekendDay(date) ? FISH_UNITS / WEEKEND_FISH_SECONDS : FISH_UNITS / FISH_SECONDS);

const totalUnits = sessions => sessions.reduce((sum, s) => sum + s.seconds * unitsPerSecond(s.endedAt), 0);

// count all fish earned with these sessions
export const fishEarned = sessions => Math.floor(totalUnits(sessions) / FISH_UNITS);

// count the units already saved towards the next fish
export const unitsTowardFish = sessions => totalUnits(sessions) % FISH_UNITS;

// count the focus minutes the next fish still needs at today's rate, when `unitsSaved` units are already collected
export function minutesLeftForFish(unitsSaved, now = new Date()) {
  const left = FISH_UNITS - (unitsSaved % FISH_UNITS);
  return Math.ceil(left / unitsPerSecond(now) / 60);
}

// count the focus minutes the next fish still needs after these sessions
export const minutesToNextFish = (sessions, now = new Date()) => minutesLeftForFish(unitsTowardFish(sessions), now);

export const pantryCount = (sessions, feeds) => Math.max(0, fishEarned(sessions) - feeds.length);

// count the feeds since local midnight
export function feedsToday(feeds, now = new Date()) {
  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  return feeds.filter(t => new Date(t) >= midnight).length;
}

// tell whether the user can feed now, and if not, why
export function feedStatus(sessions, feeds, now = new Date()) {
  if (pantryCount(sessions, feeds) === 0) return { canFeed: false, reason: 'empty' };
  if (feedsToday(feeds, now) >= FEEDS_PER_DAY) return { canFeed: false, reason: 'full' };
  return { canFeed: true, reason: null };
}

// compute the fullness now (0–100): the cat starts full (at its first session, or now
// for a brand-new user), then drains steadily, and each feed adds FISH_FULLNESS
export function fullness(sessions, feeds, now = new Date()) {
  const times = [...sessions.map(s => s.endedAt), ...feeds].map(t => new Date(t).getTime());
  if (times.length === 0) return 100;

  let level = 100;
  let at = Math.min(...times);
  const meals = feeds.map(t => new Date(t).getTime()).filter(t => t <= now.getTime()).sort((a, b) => a - b);
  for (const meal of meals) {
    level = Math.max(0, level - ((meal - at) / HOUR) * DRAIN_PER_HOUR);
    level = Math.min(100, level + FISH_FULLNESS);
    at = meal;
  }
  level = Math.max(0, level - ((now.getTime() - at) / HOUR) * DRAIN_PER_HOUR);
  return Math.round(level);
}