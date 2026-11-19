import { useEffect, useRef } from 'react';
import { useI18n } from '../../i18n';
import './DiscardPrompt.css';

// ask before a modal with unsaved changes closes: cover the modal's card,
// so the user either goes back to the form or closes it on purpose
// (Escape = stay, the safe choice)
//
// the modal behind it darkens and a small card pops up in front, with the
// usual layout: title, text, two equal buttons (Cancel-style left, main right)
//
// props
// - onStay     back to the form, nothing lost
// - onDiscard  close without saving
export default function DiscardPrompt({ onStay, onDiscard }) {
  const { t } = useI18n();
  const stayRef = useRef(null);

  useEffect(() => {
    stayRef.current?.focus();
    const onKey = e => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onStay();
    };
    window.addEventListener('keydown', onKey, true); // run before the modal's own Escape handler
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onStay]);

  return (
    // darken the modal behind and pop a small card up in front of it
    <div
      className="absolute inset-0 z-20 flex items-center justify-center p-5"
      style={{ borderRadius: 'inherit', background: 'rgba(0, 0, 0, 0.55)', backdropFilter: 'blur(3px)', animation: 'discard-fade .2s ease-out' }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="discard-title"
        aria-describedby="discard-text"
        className="w-full max-w-sm p-6 text-center"
        style={{
          borderRadius: 24,
          background: 'var(--card)',
          border: '1px solid var(--line)',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.55)',
          animation: 'discard-pop .25s cubic-bezier(.3, 1.4, .5, 1)',
        }}
      >
        <h2 id="discard-title" className="disp text-2xl" style={{ paddingRight: 0 }}>{t('modal.discard.title')}</h2>
        <p id="discard-text" className="text-sm mt-2" style={{ color: 'var(--cream)' }}>
          {t('modal.discard.text')}
        </p>
        <div className="grid grid-cols-2 gap-3 mt-6">
          <button type="button" className="solid-pill py-3 text-sm" onClick={onDiscard} data-cy="discard-leave">
            {t('modal.discard.leave')}
          </button>
          <button ref={stayRef} data-cy="discard-stay" type="button" className="lime py-3 text-sm" onClick={onStay}>
            {t('modal.discard.stay')}
          </button>
        </div>
      </div>
    </div>
  );
}