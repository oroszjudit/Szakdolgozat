import { RotateCcw } from 'lucide-react';
import { useI18n } from '../../i18n';

// show the fallback of ErrorBoundary
//
// props
// - error       the caught error (not shown: ErrorBoundary logs it to the console)
// - onRetry     re-render the broken part
// - onHome      optional: go to a safe page
// - fullPage    true for the top-level boundary (the whole app crashed)
export default function ErrorScreen({ onRetry, onHome, fullPage = false }) {
  const { t } = useI18n();
  return (
    <div
      className={fullPage ? 'min-h-screen flex items-center justify-center px-4' : 'flex justify-center px-4 sm:px-6 mt-10'}
      style={fullPage ? { background: 'var(--bg, #0f0f12)', color: 'var(--text, #f4f1ea)' } : undefined}
      role="alert"
    >
      <div className="page-enter card w-full max-w-lg flex flex-col items-center text-center px-6 py-12" style={{ borderRadius: 30 }}>
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5"
          style={{ background: 'color-mix(in srgb, var(--lime, #c6f36b) 12%, transparent)', color: 'var(--lime, #c6f36b)' }}
        >
          <RotateCcw className="w-7 h-7" />
        </div>
        <h1 className="disp text-3xl">{t('error.title')}</h1>
        <p className="text-sm mt-2 max-w-sm" style={{ color: 'var(--muted, #9a978f)' }}>
          {t('error.text')}
        </p>
        <div className="flex flex-wrap justify-center gap-3 mt-7">
          <button type="button" className="lime px-7 py-3 text-sm" onClick={onRetry}>
            {t('error.retry')}
          </button>
          {onHome && (
            <button type="button" className="solid-pill px-6 py-3 text-sm" onClick={onHome}>
              {t('common.backToStudy')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}