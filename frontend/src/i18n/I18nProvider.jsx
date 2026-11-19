import { useCallback, useEffect, useMemo, useState } from 'react';
import { I18nContext } from './I18nContext';
import en from './en';
import hu from './hu';
import { LANGUAGES, setActiveLanguage } from './active';

// translate the app (i18n) without an extra library
//
// - every visible text lives in a dictionary (en.js, hu.js) under a key, e.g. 'settings.title'
// - components call t('settings.title') or t('toast.saved', { name }) instead of writing text
// - a value is a string with {placeholders} or a function (for plurals and grammar)
// - a key missing from Hungarian falls back to English, and a missing English key shows the key,
//   so a forgotten translation is visible but never breaks the page
// - the choice is saved in localStorage; the first visit follows the browser language
const DICTIONARIES = { en, hu };
const STORAGE_KEY = 'catslock_lang';

function initialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && DICTIONARIES[saved]) return saved;
  } catch {
    // fall through when the storage is blocked
  }
  return navigator.language?.toLowerCase().startsWith('hu') ? 'hu' : 'en';
}

function translate(lang, key, vars = {}) {
  const value = DICTIONARIES[lang][key] ?? en[key];
  if (value === undefined) return key;
  if (typeof value === 'function') return value(vars);
  return value.replace(/\{(\w+)\}/g, (_, name) => (vars[name] ?? `{${name}}`));
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLanguage);
  setActiveLanguage(lang); // keep the language for plain functions such as formatDuration (see active.js)

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore a blocked storage
    }
  }, [lang]);

  const setLang = useCallback(next => DICTIONARIES[next] && setLangState(next), []);
  const t = useCallback((key, vars) => translate(lang, key, vars), [lang]);

  // tIn(lang, key) gives a text in a given language, e.g. the "language changed" toast in the new language
  const value = useMemo(() => ({ lang, setLang, t, tIn: translate, locale: LANGUAGES[lang].locale, languages: LANGUAGES }), [lang, setLang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}