import { useState } from 'react';
import { Target, Zap, Moon, Sun } from 'lucide-react';
import Cat3D from './cat3d/Cat3D';
import { makeReaction } from './cat3d/catAnimation';
import { FluidBackground, FluidCard } from './fluid';
import { useI18n } from '../i18n';
import { PRESET_MODES } from './timer/timerModes';
import { CAT_NAME_MAX, cleanText, hasVisibleText } from '../lib/validation';

const TOTAL_STEPS = 3;

// list the learning answers (texts: ob.learn.<id> in the dictionaries)
const LEARN_OPTIONS = [
  { id: 'deep', Icon: Target },
  { id: 'burst', Icon: Zap },
  { id: 'night', Icon: Moon },
  { id: 'morning', Icon: Sun },
];

// offer the three fixed rhythms (texts: ob.style.<id> and ob.style.<id>.text); lengths from timerModes.js
const OB_STYLES = ['classic', 'focused', 'deep'].map(id => ({ id, focus: PRESET_MODES[id].focus, rest: PRESET_MODES[id].break }));

// style the selectable option cards the same way
const optionStyle = isSelected => ({
  background: isSelected ? 'color-mix(in srgb, var(--lime) 12%, transparent)' : 'var(--field)',
  border: '1px solid ' + (isSelected ? 'var(--lime)' : 'var(--line)'),
  boxShadow: isSelected ? '0 0 22px color-mix(in srgb, var(--lime) 20%, transparent)' : 'none',
});

// show one onboarding step; the card has the same size on every step (fixed height
// from the sm breakpoint), so nothing jumps: title on top, content in the
// middle (scrolls only if a phone is very small), buttons pinned to the bottom
function StepCard({ title, description, footer, children }) {
  return (
    <div className="fadeup card w-full flex flex-col p-6 sm:p-10 sm:h-[600px]" style={{ borderRadius: 30 }}>
      <h1 className="disp text-3xl sm:text-4xl text-center">{title}</h1>
      {description && (
        <p className="text-base mt-3 text-center leading-relaxed mx-auto max-w-md" style={{ color: 'var(--cream)' }}>
          {description}
        </p>
      )}
      <div className="flex-1 min-h-0 overflow-y-auto mt-8 flex flex-col justify-center">{children}</div>
      {footer && <div className="flex items-center justify-between gap-3 mt-8">{footer}</div>}
    </div>
  );
}

export default function Onboarding({ setRhythm, setPrefs, setCatName, done }) {
  const { t } = useI18n();
  const [step, setStep] = useState(1);
  const [picks, setPicks] = useState([]);
  const [style, setStyle] = useState('classic');
  const [name, setName] = useState('');
  const [touched, setTouched] = useState(false); // show the name error only after typing
  const [greet] = useState(() => makeReaction('greet')); // wave when the user meets the cat
  const [happy] = useState(() => makeReaction('pet')); // be happy once the cat has a name

  // suggest a rhythm from the answers: long sessions -> Deep, long and short -> Focused, otherwise Pomodoro
  const likesDeep = picks.includes('deep');
  const likesBursts = picks.includes('burst');
  const suggested = likesDeep && likesBursts ? 'focused' : likesDeep ? 'deep' : 'classic';

  const trimmedName = cleanText(name);
  const nameValid = hasVisibleText(trimmedName) && trimmedName.length <= CAT_NAME_MAX;

  const toggle = id => setPicks(list => (list.includes(id) ? list.filter(x => x !== id) : [...list, id]));
  const toStyleStep = () => {
    setStyle(suggested);
    setStep(2);
  };
  const finish = e => {
    e.preventDefault();
    if (!nameValid) {
      setTouched(true);
      return;
    }
    setRhythm(style);
    setPrefs(picks);
    setCatName(trimmedName);
    setStep(TOTAL_STEPS + 1);
  };

  return (
    <>
      <FluidBackground className="fixed inset-0 -z-10" curtain={0.5} />

      {/* centre the steps in the visible area under the navigation bar */}
      <main data-cy="onboarding-page" className="min-h-[calc(100vh-9rem)] flex flex-col items-center justify-center px-4 sm:px-6 pb-10">
        <div className="w-full max-w-2xl">
          {/* keep the progress line at a fixed height, also on the last screen, so the card never moves */}
          <div
            className="flex items-center gap-3 max-w-xs mx-auto mb-6 h-5"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={TOTAL_STEPS}
            aria-valuenow={Math.min(step, TOTAL_STEPS)}
            aria-label={t('ob.step', { step: Math.min(step, TOTAL_STEPS), total: TOTAL_STEPS })}
          >
            {Array.from({ length: TOTAL_STEPS }, (_, i) => i + 1).map(i => (
              <div
                key={i}
                className="h-1.5 flex-1 rounded-full transition-all duration-500"
                style={{
                  background: i <= step ? 'var(--lime)' : 'var(--surface-off)',
                  boxShadow: i <= step ? '0 0 10px color-mix(in srgb, var(--lime) 50%, transparent)' : 'none',
                }}
              />
            ))}
            <span className="text-sm whitespace-nowrap" style={{ color: 'var(--muted)' }}>
              {step > TOTAL_STEPS ? t('ob.done') : t('ob.stepShort', { step, total: TOTAL_STEPS })}
            </span>
          </div>

          {step === 1 && (
            <StepCard
              key="step-1"
              title={t('ob.learn.title')}
              description={t('ob.learn.text')}
              footer={
                <>
                  <button className="text-sm px-3 py-2" style={{ color: 'var(--muted)' }} onClick={toStyleStep} data-cy="ob-skip">
                    {t('ob.skip')}
                  </button>
                  <button className="lime px-8 py-3 text-sm disabled:opacity-40 disabled:cursor-not-allowed" disabled={!picks.length} onClick={toStyleStep} data-cy="ob-continue">
                    {t('common.continue')}
                  </button>
                </>
              }
            >
              <div className="grid sm:grid-cols-2 gap-3" role="group" aria-label={t('ob.learn.title')}>
                {LEARN_OPTIONS.map(({ id, Icon }) => {
                  const isSelected = picks.includes(id);
                  return (
                    <FluidCard
                      key={id}
                      as="button"
                      type="button"
                      role="checkbox"
                      aria-checked={isSelected}
                      selected={isSelected}
                      onClick={() => toggle(id)}
                      data-cy={`ob-learn-${id}`}
                      className="text-left rounded-2xl px-4 py-4 transition-colors"
                      contentClassName="flex items-center gap-3"
                      style={optionStyle(isSelected)}
                    >
                      <Icon className="w-5 h-5 shrink-0" style={{ color: isSelected ? 'var(--lime)' : 'var(--muted)' }} />
                      <span className="flex-1 text-base">{t(`ob.learn.${id}`)}</span>
                      <span
                        className="w-5 h-5 rounded-md flex items-center justify-center text-xs font-bold"
                        style={{
                          background: isSelected ? 'var(--lime)' : 'transparent',
                          border: '1px solid ' + (isSelected ? 'var(--lime)' : 'var(--control-border)'),
                          color: 'var(--ink)',
                        }}
                      >
                        {isSelected ? '✓' : ''}
                      </span>
                    </FluidCard>
                  );
                })}
              </div>
            </StepCard>
          )}

          {step === 2 && (
            <StepCard
              key="step-2"
              title={t('ob.style.title')}
              description={t('ob.style.text')}
              footer={
                <>
                  <button className="solid-pill px-6 py-3 text-sm" onClick={() => setStep(1)}>
                    {t('common.back')}
                  </button>
                  <button className="lime px-8 py-3 text-sm" onClick={() => setStep(3)} data-cy="ob-continue">
                    {t('common.continue')}
                  </button>
                </>
              }
            >
              <div className="grid sm:grid-cols-3 gap-3" role="radiogroup" aria-label={t('ob.style.title')}>
                {OB_STYLES.map(({ id, focus, rest }) => {
                  const isSelected = style === id;
                  return (
                    <FluidCard
                      key={id}
                      as="button"
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      selected={isSelected}
                      onClick={() => setStyle(id)}
                      data-cy={`ob-style-${id}`}
                      className="text-left rounded-2xl p-5 transition-colors h-full"
                      style={optionStyle(isSelected)}
                    >
                      <span className="disp text-2xl block" style={{ color: isSelected ? 'var(--lime)' : 'var(--text)' }}>
                        {t(`ob.style.${id}`)}
                      </span>
                      <span className="text-base mt-3 block">{t('ob.style.focus', { minutes: focus })}</span>
                      <span className="text-base block" style={{ color: 'var(--muted)' }}>
                        {t('ob.style.break', { minutes: rest })}
                      </span>
                      <span className="text-sm mt-3 leading-relaxed block" style={{ color: 'var(--cream)' }}>
                        {t(`ob.style.${id}.text`)}
                      </span>
                      {/* always reserve this line, so the cards stay the same height */}
                      <span className="text-xs mt-3 font-semibold block min-h-[1rem]" style={{ color: 'var(--lime)' }}>
                        {picks.length > 0 && id === suggested ? t('ob.suggested') : ''}
                      </span>
                    </FluidCard>
                  );
                })}
              </div>
            </StepCard>
          )}

          {step === 3 && (
            <form onSubmit={finish} noValidate>
              <StepCard
                key="step-3"
                title={t('ob.name.title')}
                description={t('ob.name.text')}
                footer={
                  <>
                    <button type="button" className="solid-pill px-6 py-3 text-sm" onClick={() => setStep(2)}>
                      {t('common.back')}
                    </button>
                    <button type="submit" data-cy="ob-finish" className="lime px-8 py-3 text-sm disabled:opacity-40 disabled:cursor-not-allowed" disabled={!nameValid}>
                      {t('ob.finish')}
                    </button>
                  </>
                }
              >
                <div className="w-40 mx-auto">
                  <div className="cat-stage">
                    <Cat3D base="Idle" reaction={greet} framing="portrait" />
                  </div>
                </div>

                <div className="w-full max-w-sm mx-auto mt-6">
                  <label htmlFor="cat-name" className="text-sm mb-2 block text-center" style={{ color: 'var(--cream)' }}>
                    {t('ob.name.label')}
                  </label>
                  <div
                    className="fld rounded-full px-5 flex items-center"
                    style={{ border: '1px solid ' + (touched && !nameValid ? 'var(--danger-line)' : 'var(--line)'), background: 'var(--field)' }}
                  >
                    <input
                      id="cat-name"
                      value={name}
                      onChange={e => {
                        setName(e.target.value);
                        setTouched(true);
                      }}
                      maxLength={CAT_NAME_MAX}
                      autoComplete="off"
                      autoFocus
                      className="flex-1 min-w-0 bg-transparent py-3 text-base text-center outline-none"
                      style={{ color: 'var(--text)' }}
                    />
                    <span className="text-xs" style={{ color: 'var(--muted)' }}>
                      {trimmedName.length}/{CAT_NAME_MAX}
                    </span>
                  </div>
                  <div className="text-sm mt-2 text-center min-h-[1.25rem]" role="alert" style={{ color: 'var(--danger)' }}>
                    {touched && !nameValid ? t('ob.name.error') : ''}
                  </div>
                </div>
              </StepCard>
            </form>
          )}

          {step > TOTAL_STEPS && (
            <StepCard key="done" title={t('ob.ready.title', { catName: trimmedName })} description={t('ob.ready.text', { rhythm: t(`rhythm.${style}`) })}>
              <div className="w-48 mx-auto">
                <div className="cat-stage">
                  <Cat3D base="Idle" reaction={happy} framing="portrait" />
                </div>
              </div>
              <button className="lime px-8 py-3 text-sm mt-8 mx-auto" onClick={done} data-cy="ob-start">
                {t('ob.start')}
              </button>
            </StepCard>
          )}
        </div>
      </main>
    </>
  );
}