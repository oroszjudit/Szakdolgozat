import { useCallback, useMemo, useRef, useState } from 'react';
import { ToastContext } from './ToastContext';
import { useI18n } from '../i18n';
import './toast.css';

const DEFAULT_DURATION = 3500; // ms
const MAX_VISIBLE = 3;

// hold the visible toasts and show them at the top right;
// tones: 'info' (default), 'success', 'rest';
// an optional action button, e.g. { label: 'Undo', onClick }
export default function ToastProvider({ children }) {
  const { t: translate } = useI18n(); // rename `t`, because the toast items below are called t
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback(id => {
    setToasts(list => list.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, { tone = 'info', duration = DEFAULT_DURATION, action = null } = {}) => {
      const id = nextId.current++;
      setToasts(list => [...list.slice(-(MAX_VISIBLE - 1)), { id, message, tone, action }]);
      setTimeout(() => dismiss(id), duration);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map(t => (
          <div key={t.id} className={`toast toast--${t.tone}`} data-cy="toast">
            <span className="toast__dot" aria-hidden="true" />
            <span className="toast__text">{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="toast__action"
                data-cy="toast-action"
                onClick={() => {
                  t.action.onClick();
                  dismiss(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
            <button type="button" className="toast__close" aria-label={translate('common.dismiss')} onClick={() => dismiss(t.id)}>
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}