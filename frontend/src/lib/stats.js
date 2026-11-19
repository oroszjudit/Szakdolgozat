import { getActiveLanguage } from '../i18n/active';

// compute statistics over saved study sessions (pure functions: no React, no storage);
// a session looks like: { id, subject, seconds, mode, endedAt: ISO string }

// use short hour / minute units per language
const DURATION_UNITS = { en: ['h', 'm'], hu: [' ó', ' p'] };

// format a duration: 1500 -> "25m" / "25 p", 5100 -> "1h 25m" / "1 ó 25 p" (in the active language)
export function formatDuration(totalSeconds) {
  const [h, m] = DURATION_UNITS[getActiveLanguage()] || DURATION_UNITS.en;
  const minutes = Math.round(totalSeconds / 60);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}${m}`;
  if (rest === 0) return `${hours}${h}`; // whole hours: no "00 p"
  return `${hours}${h} ${String(rest).padStart(2, '0')}${m}`;
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

// find Monday 00:00 of the week containing `date`
function startOfWeek(date) {
  const d = startOfDay(date);
  const daysSinceMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - daysSinceMonday);
  return d;
}

export function sumSeconds(sessions) {
  return sessions.reduce((total, s) => total + s.seconds, 0);
}

// keep the sessions that ended on the same calendar day as `day`
export function sessionsOnDay(sessions, day) {
  const start = startOfDay(day);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return sessions.filter(s => {
    const t = new Date(s.endedAt);
    return t >= start && t < end;
  });
}

// tell whether a date is a Saturday or a Sunday (local time): the weekly rest days
export const isWeekendDay = (date = new Date()) => [0, 6].includes(new Date(date).getDay());

// count the study days in a row, back from today (or yesterday);
// the weekend is a rest: a Saturday or Sunday without study neither breaks
// the streak nor adds to it, and a weekend day with study adds 1, like any day
// (same rule on the server: backend/lib/time.js)
export function dayStreak(sessions, now = new Date()) {
  const day = startOfDay(now);
  if (sessionsOnDay(sessions, day).length === 0) day.setDate(day.getDate() - 1);

  let streak = 0;
  for (;;) {
    if (sessionsOnDay(sessions, day).length > 0) streak++;
    else if (!isWeekendDay(day)) break; // a missed weekday ends the streak
    day.setDate(day.getDate() - 1);
  }
  return streak;
}

// add up the focus seconds of each day of the current week, Monday first
export function weekSeconds(sessions, now = new Date()) {
  const monday = startOfWeek(now);
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    return sumSeconds(sessionsOnDay(sessions, day));
  });
}

// add up the time per subject, largest first, with a percentage relative to the largest;
// the subjects on the user's list are shown too, with 0 if they have no time yet
export function timeBySubject(sessions, listed = []) {
  const totals = Object.fromEntries(listed.map(subject => [subject, 0]));
  for (const s of sessions) totals[s.subject] = (totals[s.subject] || 0) + s.seconds;

  const max = Math.max(1, ...Object.values(totals));
  return Object.entries(totals)
    .map(([subject, seconds]) => ({ subject, seconds, percentage: Math.round((seconds / max) * 100) }))
    .sort((a, b) => b.seconds - a.seconds);
}

// count this week's sessions that ended between 23:00 and 04:00
export function lateNightCount(sessions, now = new Date()) {
  const weekStart = startOfWeek(now);
  return sessions.filter(s => {
    const t = new Date(s.endedAt);
    const hour = t.getHours();
    return t >= weekStart && (hour >= 23 || hour < 4);
  }).length;
}

export function longestSeconds(sessions) {
  return sessions.reduce((max, s) => Math.max(max, s.seconds), 0);
}