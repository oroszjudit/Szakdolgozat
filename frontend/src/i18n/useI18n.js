import { useContext } from 'react';
import { I18nContext } from './I18nContext';

// return { lang, setLang, t, tIn, locale, languages }
export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
