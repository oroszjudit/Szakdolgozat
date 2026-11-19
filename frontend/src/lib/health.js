// check the healthy-study rules (pure functions, so they are easy to test);
// the Settings switches decide whether each rule is used

const HOUR = 3600;

// move the late-night reminder and the quiet hours with the chronotype (when in the day
// someone studies best) instead of using one fixed clock: performance is higher when
// a task falls in the person's preferred time of day ("synchrony effect":
// May, Hasher & Stoltzfus, 1993; Goldstein et al., 2007)
//
// hours are [start, end) on a 24 h clock and may wrap past midnight
export const CHRONOTYPES = {
  morning: { late: [22, 4], quiet: [21, 6] },
  neutral: { late: [23, 4], quiet: [22, 7] },
  night: { late: [1, 5], quiet: [0, 9] },
};

// read the chronotype from the onboarding answers (settings.prefs): both or neither picked = neutral
export function chronotypeOf(prefs = []) {
  const morning = prefs.includes('morning');
  const night = prefs.includes('night');
  if (morning && !night) return 'morning';
  if (night && !morning) return 'night';
  return 'neutral';
}

const inWindow = (hour, [start, end]) => (start <= end ? hour >= start && hour < end : hour >= start || hour < end);
const windowOf = chronotype => CHRONOTYPES[chronotype] || CHRONOTYPES.neutral;

// tell whether it is late night for this chronotype (neutral: 11 PM – 4 AM)
export const isLateNight = (date = new Date(), chronotype = 'neutral') => inWindow(date.getHours(), windowOf(chronotype).late);

// tell whether it is quiet hours for this chronotype (neutral: 10 PM – 7 AM): dimmed screen and no sounds
export const isQuietHours = (date = new Date(), chronotype = 'neutral') => inWindow(date.getHours(), windowOf(chronotype).quiet);

// label an hour in the given locale: "11 PM" in English, "23:00" in Hungarian
export const hourLabel = (hour, locale = 'en-GB') =>
  locale.startsWith('hu') ? `${hour}:00` : new Date(2000, 0, 1, hour).toLocaleTimeString('en-US', { hour: 'numeric' });

// nudge after 2 hours of focus without a real rest
export const LONG_STUDY_SECONDS = 2 * HOUR;

// do not count a gap shorter than this between two sessions as a real rest
const REST_GAP_MS = 20 * 60 * 1000;

// add up the focus time of the current unbroken run of sessions: walk back from the
// newest session and stop at the first gap of 20+ minutes
export function continuousFocusSeconds(sessions, now = new Date()) {
  const sorted = [...sessions].sort((a, b) => new Date(b.endedAt) - new Date(a.endedAt));
  let total = 0;
  let chainStart = now.getTime(); // start time of the session added last

  for (const session of sorted) {
    const end = new Date(session.endedAt).getTime();
    if (chainStart - end > REST_GAP_MS) break;
    total += session.seconds;
    chainStart = end - session.seconds * 1000;
  }
  return total;
}