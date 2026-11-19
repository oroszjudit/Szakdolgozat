// describe the timer modes; durations are in minutes, and focus 0 means an open "Flow" session
// that counts up instead of down; Pomodoro has a long break: after every 4th focus round it is 15 minutes

export const PRESET_MODES = {
  classic: { name: 'Pomodoro', focus: 25, break: 5, longBreak: 15, longEvery: 4 },
  focused: { name: 'Focused', focus: 45, break: 10 },
  deep: { name: 'Deep Session', focus: 90, break: 15 },
  flow: { name: 'Flow', focus: 0, break: 0 },
};

// limit the custom timer, in minutes (the − / + buttons change by 1 minute)
export const CUSTOM_LIMITS = {
  focus: { min: 5, max: 180 },
  break: { min: 1, max: 60 },
};

// store the running timer under this localStorage key (shared by TimerPanel and FocusHub)
export const TIMER_STORAGE_KEY = 'catslock_running_timer';

// store the Study page's choices under this key: the mode of the current session, and the last subject
export const FOCUS_STORAGE_KEY = 'catslock_focus';

// do not save sessions shorter than this (accidental clicks)
export const MIN_SESSION_SECONDS = 60;

// limit the length of a saved session when it is fixed afterwards, in minutes (same limits on the server)
export const EDIT_LIMITS = { min: 1, max: 300 };

// turn a mode key ('classic', ..., 'custom') into its settings
export function getMode(key, customTimer) {
  if (key === 'custom' && customTimer) return { name: 'Custom', ...customTimer };
  return PRESET_MODES[key] || PRESET_MODES.classic;
}

// translate a mode name; sessions store the English name (mode.name), so old
// sessions are shown in the current language too, and unknown names stay as they are
export const modeName = (name, t) => t(`mode.${name}`, {}) === `mode.${name}` ? name : t(`mode.${name}`);

// write the mode label: "Pomodoro (25/5)", "Flow (Open)" / "Flow (Nyitott)"
export function modeLabel(mode, t) {
  const name = modeName(mode.name, t);
  return mode.focus === 0 ? `${name} (${t('mode.open')})` : `${name} (${mode.focus}/${mode.break})`;
}

// accept a whole number inside { min, max } (an empty field is not one)
export const isInRange = (value, { min, max }) => Number.isInteger(value) && value >= min && value <= max;

// keep a number inside { min, max }
export function clamp(value, { min, max }) {
  return Math.min(max, Math.max(min, value));
}