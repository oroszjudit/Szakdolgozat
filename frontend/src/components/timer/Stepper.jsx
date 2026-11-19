import { useI18n } from '../../i18n';
import { clamp, isInRange } from './timerModes';

const STEP = 1; // minutes per − / + click

// show a minutes field with − / + buttons;
// use a plain text field (numeric keyboard on phones) instead of type="number",
// so the browser does not add its own arrow buttons
export default function Stepper({ id, label, value, onChange, limits }) {
  const { t } = useI18n();
  const numeric = Number(value);
  const step = delta => onChange(clamp((value === '' ? limits.min : numeric) + delta, limits));

  return (
    <div>
      <label htmlFor={id} className="text-xs" style={{ color: 'var(--muted)' }}>
        {label}
      </label>
      <div className="flex items-center gap-3 mt-2">
        <button type="button" className="solid-pill w-11 h-11 text-lg shrink-0" aria-label={t('stepper.decrease', { label })} onClick={() => step(-STEP)} disabled={numeric <= limits.min}>
          −
        </button>
        <div className="fld flex-1 flex items-baseline justify-center gap-1 rounded-full py-2" style={{ border: '1px solid var(--line)', background: 'var(--field)' }}>
          <input
            id={id}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={value}
            onChange={e => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, 3); // keep numbers only
              onChange(digits === '' ? '' : Number(digits));
            }}
            className="w-20 bg-transparent text-center disp text-3xl outline-none"
            style={{ color: 'var(--cream)' }}
          />
          <span className="text-xs" style={{ color: 'var(--muted)' }}>{t('stepper.min')}</span>
        </div>
        <button type="button" className="solid-pill w-11 h-11 text-lg shrink-0" aria-label={t('stepper.increase', { label })} onClick={() => step(STEP)} disabled={numeric >= limits.max}>
          +
        </button>
      </div>
      <p className="text-xs mt-1.5 text-center" style={{ color: isInRange(value, limits) ? 'var(--muted)' : 'var(--danger)' }}>
        {t('stepper.range', { min: limits.min, max: limits.max })}
      </p>
    </div>
  );
}

