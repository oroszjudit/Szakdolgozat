import { Fish } from 'lucide-react';
import Modal from '../modal/Modal';
import { formatDuration } from '../../lib/stats';
import { subjectName } from '../../lib/subjects';
import { useI18n } from '../../i18n';
import { modeName } from './timerModes';

// show one small labelled value in the summary grid
function Stat({ label, value }) {
  return (
    <div className="rounded-2xl px-3 py-3 text-center" style={{ background: 'var(--field)', border: '1px solid var(--line)' }}>
      <div className="text-[11px]" style={{ color: 'var(--muted)' }}>{label}</div>
      {/* wrap instead of cutting off, so a long subject name is always readable */}
      <div className="text-sm font-semibold mt-1 leading-snug break-words">{value}</div>
    </div>
  );
}

// show the summary after a focus block ends
//
// props
// - session       { subject, seconds, mode, fish, minutesToNext }
//                 fish: fish earned with this session (focus time, 25 min = 1)
// - catName
// - todaySeconds  total studied today, including this session
// - streak        current day streak
// - breakMinutes  length of the break that has just started (0 = none)
// - onClose
export default function SessionSummaryModal({ session, catName, todaySeconds, streak, breakMinutes, onClose }) {
  const { t } = useI18n();
  const subject = subjectName(session.subject, t);
  return (
    <Modal title={t('summary.title')} onClose={onClose}>
      <div className="text-center" data-cy="session-summary">
        <div className="text-xs tracking-[.2em] uppercase" style={{ color: 'var(--lime)' }}>
          {t('summary.title')}
        </div>
        <div className="disp text-6xl mt-3">{formatDuration(session.seconds)}</div>
        <p className="text-sm mt-2" style={{ color: 'var(--muted)' }}>
          {t('summary.of', { subject })} · {modeName(session.mode, t)}
        </p>

        <div
          className="mt-6 rounded-2xl px-4 py-3 text-sm"
          style={{
            background: 'color-mix(in srgb, var(--lime) 12%, transparent)',
            border: '1px solid color-mix(in srgb, var(--lime) 35%, transparent)',
            color: 'var(--cream)',
          }}
        >
          <Fish className="inline w-4 h-4 mr-2 align-[-2px]" style={{ color: 'var(--lime)' }} />
          {session.fish > 0 ? t('summary.fish', { count: session.fish, catName }) : t('summary.fishNext', { minutes: session.minutesToNext })}
        </div>

        <div className="grid grid-cols-3 gap-2.5 mt-4">
          <Stat label={t('common.subject')} value={subject} />
          <Stat label={t('common.today')} value={formatDuration(todaySeconds)} />
          <Stat label={t('summary.streak')} value={t('common.days', { count: streak })} />
        </div>

        {breakMinutes > 0 && (
          <p className="text-xs mt-5" style={{ color: 'var(--muted)' }}>
            {t('summary.breakStarted', { minutes: breakMinutes, catName })}
          </p>
        )}

        <button type="button" className="lime w-full py-3.5 text-sm mt-6" onClick={onClose} autoFocus data-cy="summary-close">
          {breakMinutes > 0 ? t('summary.enjoyBreak') : t('common.continue')}
        </button>
      </div>
    </Modal>
  );
}