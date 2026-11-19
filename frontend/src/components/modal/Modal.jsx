import { X } from 'lucide-react';
import ModalBackdrop from './ModalBackdrop';
import DiscardPrompt from './DiscardPrompt';
import useBodyScrollLock from './useBodyScrollLock';
import useCloseGuard from './useCloseGuard';
import { useI18n } from '../../i18n';
import '../timer/timer.css';

// show the shared modal shell: blurred liquid backdrop, centred card, close button;
// it closes on Escape, on × and on a click outside, and the page behind it cannot scroll
// 
// with `dirty` set (unsaved changes) none of those close it straight away, the user is
// asked first (DiscardPrompt); the form's own Cancel button still closes at once,
// because that is an explicit choice
// 
// props
//  - title     accessible name of the dialog
//  - onClose   called when the user dismisses the modal
//  - dirty     true while the form holds changes that are not saved
//  - maxWidth  Tailwind max-width class for the card
export default function Modal({ title, onClose, dirty = false, children, maxWidth = 'max-w-xl' }) {
  const { t } = useI18n();
  const { asking, requestClose, stay } = useCloseGuard({ dirty, onClose });
  useBodyScrollLock();

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={title}>
      <ModalBackdrop />
      <div className="absolute inset-0 overflow-y-auto flex px-4 py-8" onMouseDown={e => e.target === e.currentTarget && requestClose()}>
        <div
          className={`modal-card card relative z-10 w-full ${maxWidth} m-auto p-6 sm:p-9 fadeup`}
          style={{
            borderRadius: 30,
            background: 'var(--glass)',
            border: '1px solid var(--line)',
            boxShadow: '0 30px 90px rgba(0,0,0,.5), 0 0 80px var(--accent-glow)',
          }}
        >
          {/* keep room for this button on the right of the modal's title (.modal-card h2 in overrides.css) */}
          <button type="button" onClick={requestClose} aria-label={t('common.close')} data-cy="modal-close" className="solid-pill absolute top-5 right-5 w-11 h-11 flex items-center justify-center">
            <X className="w-5 h-5" strokeWidth={2.5} />
          </button>
          {children}
          {asking && <DiscardPrompt onStay={stay} onDiscard={onClose} />}
        </div>
      </div>
    </div>
  );
}
