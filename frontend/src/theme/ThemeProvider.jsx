import { useEffect, useState } from 'react';
import { ThemeContext } from './ThemeContext';
import { DEFAULT_THEME_ID, PHASES, THEMES, THEME_LIST } from './themes';

const STORAGE_KEY = 'catslock_theme';

// collect every variable any theme sets
const ALL_VAR_NAMES = [...new Set(THEME_LIST.flatMap(t => Object.keys(t.vars)))];

function loadThemeId() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return THEMES[saved] ? saved : DEFAULT_THEME_ID;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

// apply the active theme as CSS variables on <html>,
// and expose the timer phase (focus / rest) as <html data-phase="...">;
// light themes (softThemes.js) also switch the browser's own controls
// (scrollbars, inputs) to light, and mark <html data-tone="light">
export default function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useState(loadThemeId);
  const [phase, setPhase] = useState(PHASES.FOCUS);

  const theme = THEMES[themeId];

  useEffect(() => {
    const root = document.documentElement;
    // remove first the variables only some themes set (e.g. --slot of the light themes),
    // so they do not stay behind after switching to a theme without them
    for (const name of ALL_VAR_NAMES) if (!(name in theme.vars)) root.style.removeProperty(name);
    for (const [name, value] of Object.entries(theme.vars)) {
      // mix the secondary text 40% toward the main text colour, so it stays clearly
      // "muted" but has enough contrast on its background
      const finalValue = name === '--muted' && theme.vars['--text'] ? `color-mix(in srgb, ${value} 60%, ${theme.vars['--text']})` : value;
      root.style.setProperty(name, finalValue);
    }
    root.style.colorScheme = theme.light ? 'light' : 'dark';
    root.dataset.tone = theme.light ? 'light' : 'dark';
    try {
      localStorage.setItem(STORAGE_KEY, themeId);
    } catch {
      // keep the theme for this session even if the storage is unavailable
    }
  }, [theme, themeId]);

  useEffect(() => {
    document.documentElement.dataset.phase = phase;
  }, [phase]);

  const value = { theme, themeId, setThemeId, themes: THEME_LIST, phase, setPhase };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}