// list the supported languages, and keep the current one for plain (non-React) helpers:
// I18nProvider keeps `activeLanguage` up to date, and helpers such as formatDuration
// read it, so they do not need the language passed through every call
export const LANGUAGES = {
  en: { label: 'English', short: 'EN', locale: 'en-GB' },
  hu: { label: 'Magyar', short: 'HU', locale: 'hu-HU' },
};

let activeLanguage = 'en';

export const setActiveLanguage = lang => {
  activeLanguage = lang;
};

export const getActiveLanguage = () => activeLanguage;

export const activeLocale = () => LANGUAGES[activeLanguage].locale;