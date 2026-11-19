import { useContext } from 'react';
import { ThemeContext } from './ThemeContext';

// give access to the active theme and the timer phase (only inside <ThemeProvider>)
export default function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>.');
  return ctx;
}