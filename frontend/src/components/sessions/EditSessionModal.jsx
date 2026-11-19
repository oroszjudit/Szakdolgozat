import { useState } from 'react';
import Modal from '../modal/Modal';
import Stepper from '../timer/Stepper';
import { EDIT_LIMITS, isInRange } from '../timer/timerModes';
import { pillStyle } from '../ui/styles';
import { subjectName } from '../../lib/subjects';
import { useI18n } from '../../i18n';

// fix a saved session: its subject and its length
//
// props
// - session   the session to edit
// - subjects  the user's subject list
// - onSave(updatedSession)
// - onClose
export default function EditSessionModal({ session, subjects, onSave, onClose }) {
  const { t } = useI18n();
  const [subject, setSubject] = useState(session.subject);
  const [minutes, setMinutes] = useState(Math.max(1, Math.round(session.seconds / 60)));

  // keep a deleted subject on the list, so the current value is always selectable
  const options = subjects.includes(session.subject) ? subjects : [session.subject, ...subjects];
  const valid = isInRange(minutes, EDIT_LIMITS);
  const originalMinutes = Math.max(1, Math.round(session.seconds / 60));
  const changed = subject !== session.subject || minutes !== originalMinutes;

  function save(e) {
    e.preventDefault();
    if (!valid || !changed) return;
    // keep the exact seconds if only the subject changed
    const seconds = minutes === originalMinutes ? session.seconds : minutes * 60;
    onSave({ ...session, subject, seconds });
  }

  return (
    <Modal title={t('edit.title')} onClose={onClose} dirty={changed}>
      <form onSubmit={save}>
        <h2 className="disp text-3xl">{t('edit.title')}</h2>
        <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>
          {t('edit.text')}
        </p>

        <div className="mt-6">
          <div className="text-xs" style={{ color: 'var(--muted)' }}>{t('common.subject')}</div>
          <div className="flex flex-wrap gap-2 mt-2" role="radiogroup" aria-label={t('common.subject')}>
            {options.map(option => {
              const isSelected = subject === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSubject(option)}
                  className="pill px-4 py-2 text-sm"
                  style={pillStyle(isSelected)}
                >
                  {subjectName(option, t)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6">
          <Stepper id="session-minutes" label={t('custom.focusLength')} value={minutes} onChange={setMinutes} limits={EDIT_LIMITS} />
        </div>

        <div className="grid grid-cols-2 gap-3 mt-7">
          <button data-cy="modal-cancel" type="button" className="solid-pill py-3 text-sm" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button data-cy="modal-save" type="submit" className="lime py-3 text-sm disabled:opacity-40 disabled:cursor-not-allowed" disabled={!valid || !changed}>
            {t('common.save')}
          </button>
        </div>
      </form>
    </Modal>
  );
}