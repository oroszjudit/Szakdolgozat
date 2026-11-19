// work with calendar days in the user's own time zone:
// the server runs in one time zone, the users live in theirs, so "a session
// after 11 PM" or "fed today" has to mean the user's local clock

const DEFAULT_TIMEZONE = "Europe/Budapest";

function validTimezone(tz) {
  if (typeof tz !== "string" || !tz || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

// fall back to the default when the time zone is missing or unknown
const safeTz = (tz) => (validTimezone(tz) ? tz : DEFAULT_TIMEZONE);

// split a date into { year, month, day, hour, weekday (0 = Sunday) } in a time zone
function localParts(date, tz) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz(tz),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  }).formatToParts(new Date(date));
  const get = (type) => parts.find((p) => p.type === type)?.value;
  const weekdays = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")),
    weekday: weekdays[get("weekday")],
  };
}

// turn a date into a "2026-11-08" key in the user's time zone
function dayKey(date, tz) {
  const { year, month, day } = localParts(date, tz);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// step one day back from a "YYYY-MM-DD" key (noon UTC avoids daylight saving edge cases)
function previousDayKey(key) {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

// tell whether a "YYYY-MM-DD" key is a Saturday or a Sunday
const isWeekendKey = (key) => [0, 6].includes(new Date(`${key}T12:00:00Z`).getUTCDay());

// count the days in a row with a session, back from today (or yesterday),
// same as lib/stats.js on the frontend; a Saturday or Sunday without a session
// neither breaks the streak nor adds to it
function dayStreak(dates, tz, now = new Date()) {
  return streakFromDayKeys(new Set(dates.map((d) => dayKey(d, tz))), tz, now);
}

// count the same streak from a ready set of "YYYY-MM-DD" keys (the admin list gets them straight from SQL)
function streakFromDayKeys(days, tz, now = new Date()) {
  let key = dayKey(now, tz);
  if (!days.has(key)) key = previousDayKey(key); // today is not over yet, so start from yesterday
  let streak = 0;
  for (;;) {
    if (days.has(key)) streak++;
    else if (!isWeekendKey(key)) break; // stop at the first missed weekday
    key = previousDayKey(key);
  }
  return streak;
}

module.exports = { DEFAULT_TIMEZONE, validTimezone, safeTz, localParts, dayKey, previousDayKey, isWeekendKey, dayStreak, streakFromDayKeys };
