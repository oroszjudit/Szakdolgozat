import { dayStreak, isWeekendDay } from './stats';
import { fullness as fullnessOf } from './feeding';

// compute the companion's mood: a state that changes slowly, made of two meters
// (one-off reactions to events – a finished block, a reset, a fish – are
// separate: see cat3d/catAnimation.js REACTIONS)
//
// - desire to learn (0–100), from how long ago the last session ended
//   (weekend hours do not count: the weekend is a rest, the cat does not
//   miss you then):
//     under 1 day 85 (+ up to 15 for the day streak)
//     1–2 days    55
//     2–5 days    30
//     5+ days      5
// - fullness (0–100), from the fish it was given (lib/feeding.js)
//
// overall mood = 70% desire + 30% fullness, so studying matters most; the
// overall value picks the state (and with it the cat's animation):
//    72+ happy · 58+ content · 36+ sleepy · 18+ sad · below: sulky
//
// the bands are set so that a hungry cat follows the day rule exactly
// (studied today: content, 1 day: sleepy, 2 days: sad, 5 days: sulky),
// and a well-fed cat is at most one state better: feeding helps, but
// only studying makes it happy
//
// a brand-new user (no sessions yet) starts at medium desire and full,
// which is "content"

const HOUR = 36e5;
export const DESIRE_WEIGHT = 0.7;
export const FULLNESS_WEIGHT = 0.3;

// list the states from best to worst; `key` names the texts (mood.<key> and mood.<key>.text)
export const MOOD_STATES = [
  { key: 'happy', min: 72 },
  { key: 'content', min: 58 },
  { key: 'sleepy', min: 36 },
  { key: 'sad', min: 18 },
  { key: 'sulky', min: 0 },
];

export const MOOD_KEYS = MOOD_STATES.map(m => m.key);

const MAX_DAYS_CHECKED = 60; // beyond this the cat is sulky anyway

// count the hours between two moments, without the Saturday and Sunday hours in between
export function weekdayHoursBetween(from, to) {
  let ms = 0;
  let cursor = new Date(from);
  const end = new Date(to);
  for (let i = 0; cursor < end && i < MAX_DAYS_CHECKED; i++) {
    const nextMidnight = new Date(cursor);
    nextMidnight.setHours(24, 0, 0, 0);
    const stop = nextMidnight < end ? nextMidnight : end;
    if (!isWeekendDay(cursor)) ms += stop - cursor;
    cursor = stop;
  }
  if (cursor < end) ms += end - cursor; // very long absences: count the rest in full
  return ms / HOUR;
}

// compute the desire to learn (0–100) from the study history
export function desire(sessions, now = new Date()) {
  if (sessions.length === 0) return 50;
  const lastEnd = Math.max(...sessions.map(s => new Date(s.endedAt).getTime()));
  const hoursAway = weekdayHoursBetween(lastEnd, now);
  if (hoursAway < 24) return Math.min(100, 85 + Math.min(15, dayStreak(sessions, now) * 3));
  if (hoursAway < 48) return 55;
  if (hoursAway < 5 * 24) return 30;
  return 5;
}

// combine the two meters into the overall mood value (0–100)
export const overallMood = (desireValue, fullnessValue) => Math.round(DESIRE_WEIGHT * desireValue + FULLNESS_WEIGHT * fullnessValue);

// find the state a mood value belongs to
export const moodKeyOf = value => MOOD_STATES.find(m => value >= m.min).key;

// return { value, key, desire, fullness, awake }
export function computeMood(sessions, now = new Date(), feeds = []) {
  const desireValue = desire(sessions, now);
  const fullnessValue = fullnessOf(sessions, feeds, now);
  const value = overallMood(desireValue, fullnessValue);
  const key = moodKeyOf(value);
  return { value, key, desire: desireValue, fullness: fullnessValue, awake: key === 'happy' || key === 'content' };
}