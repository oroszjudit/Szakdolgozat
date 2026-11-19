import { createContext } from 'react';

// share { lang, setLang, t, tIn, locale, languages }
//
// keep the context in its own file: when a dictionary (hu.js, en.js) changes during
// development, Vite reloads I18nProvider.jsx, and a context created there would be
// a new object that the components already on screen cannot find
export const I18nContext = createContext(null);
