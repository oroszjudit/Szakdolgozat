import { useState } from 'react';
import Modal from '../modal/Modal';
import Stepper from './Stepper';
import { CUSTOM_LIMITS, isInRange } from './timerModes';
import { useI18n } from '../../i18n';

const DEFAULT_CUSTOM = { focus: 30, break: 5 };

// let the user set their own focus and break lengths;
// an accidental click outside does not lose the changed values: the modal asks first
//
// props
// - initial  { focus, break } to edit, or null for a new custom timer
// - onSave({ focus, break })
// - onClose
export default function CustomTimerModal({ initial, onSave, onClose }) {
  const { t } = useI18n();
  const start = initial || DEFAULT_CUSTOM;
  const [focus, setFocus] = useState(start.focus);
  const [rest, setRest] = useState(start.break);

  const valid = isInRange(focus, CUSTOM_LIMITS.focus) && isInRange(rest, CUSTOM_LIMITS.break);
  const dirty = focus !== start.focus || rest !== start.break;

  function submit(e) {
    e.preventDefault();
    if (valid) onSave({ focus, break: rest });
  }

  return (
    <Modal title={t('custom.title')} onClose={onClose} dirty={dirty}>
      <form onSubmit={submit} noValidate>
        <h2 className="disp text-3xl">{t('custom.heading')}</h2>
        <p className="text-sm mt-1 mb-7" style={{ color: 'var(--muted)' }}>
          {t('custom.text')}
        </p>

        <div className="flex flex-col gap-5">
          <Stepper id="custom-focus" label={t('custom.focusLength')} value={focus} onChange={setFocus} limits={CUSTOM_LIMITS.focus} />
          <Stepper id="custom-break" label={t('custom.breakLength')} value={rest} onChange={setRest} limits={CUSTOM_LIMITS.break} />
        </div>

        <p className="text-xs text-center mt-6" style={{ color: 'var(--muted)' }}>
          {valid ? t('custom.round', { minutes: focus + rest }) : t('custom.check')}
        </p>

        {/* make the buttons equally wide */}
        <div className="grid grid-cols-2 gap-3 mt-6">
          <button data-cy="modal-cancel" type="button" className="solid-pill py-3 text-sm" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button data-cy="modal-save" type="submit" className="lime py-3 text-sm disabled:opacity-40 disabled:cursor-not-allowed" disabled={!valid}>
            {t('common.save')}
          </button>
        </div>
      </form>
    </Modal>
  );
}