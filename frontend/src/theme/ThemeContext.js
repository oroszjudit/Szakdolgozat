import { createContext } from 'react';

// keep the theme context in its own module, so components can import it without
// pulling in the provider (keeps react-refresh happy: one component per file);
// shape: { theme, themeId, setThemeId, themes, phase, setPhase }
export const ThemeContext = createContext(null);