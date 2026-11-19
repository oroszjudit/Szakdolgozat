import { Compass } from 'lucide-react';
import { useI18n } from '../i18n';

// show the 404 page for any URL that is not a known page; the address bar keeps the wrong URL, so the user sees what they typed
export default function NotFound({ go, signedIn, catName }) {
  const { t } = useI18n();
  return (
    <div className="pb-32">
      <main className="page-enter mx-auto px-4 sm:px-6 mt-10 flex flex-col items-center text-center" style={{ width: 'min(96vw, 720px)' }}>
        <div className="disp leading-none" style={{ fontSize: 'clamp(5rem, 18vw, 9rem)', color: 'var(--lime)' }}>
          404
        </div>
        <h1 className="disp text-3xl sm:text-4xl mt-4">{t('notFound.title')}</h1>
        <p className="text-sm mt-3 max-w-md leading-relaxed" style={{ color: 'var(--muted)' }}>
          {t('notFound.text', { catName })}
        </p>
        <div className="flex flex-wrap justify-center gap-3 mt-8">
          <button type="button" className="lime px-7 py-3 text-sm flex items-center gap-2" onClick={() => go(signedIn ? 'focus' : 'landing')}>
            <Compass className="w-4 h-4" />
            {signedIn ? t('common.backToStudy') : t('notFound.home')}
          </button>
          {window.history.length > 1 && (
            <button type="button" className="solid-pill px-6 py-3 text-sm" onClick={() => window.history.back()}>
              {t('notFound.back')}
            </button>
          )}
        </div>
      </main>
    </div>
  );
}