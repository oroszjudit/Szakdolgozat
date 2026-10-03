import React, { useState, useEffect } from 'react';
import { Target, Zap, Moon, Sun, Wrench } from 'lucide-react';
import Cat from './Cat';
import { LiquidBackdrop } from './Liquid';

const LEARN_OPTIONS = [
  { id: 'deep', label: 'Deep focus sessions', Icon: Target },
  { id: 'burst', label: 'Short bursts', Icon: Zap },
  { id: 'night', label: 'Night owl (Late study)', Icon: Moon },
  { id: 'morning', label: 'Morning person', Icon: Sun },
  { id: 'hands', label: 'Hands-on practice', Icon: Wrench },
];

const OB_STYLES = [
  {
    id: 'classic',
    title: 'Classic',
    focusTime: '25 min focus',
    breakTime: '5 min break',
    description: 'The balanced Pomodoro approach.',
  },
  {
    id: 'focused',
    title: 'Focused',
    focusTime: '45 min focus',
    breakTime: '10 min break',
    description: 'Longer sessions, deeper flow.',
  },
  {
    id: 'deep',
    title: 'Deep',
    focusTime: '90 min focus',
    breakTime: '15 min break',
    description: 'For complex problems, coding and research.',
  },
];

const RHYTHMS_DESC = {
  classic: 'Classic Pomodoro (25/5)',
  focused: 'Focused (45/10)',
  deep: 'Deep Session (90/15)',
};

export default function Onboarding({ setRhythm, setPrefs, done }) {
  const [step, setStep] = useState(1);
  const [picks, setPicks] = useState([]);
  const [style, setStyle] = useState('classic');

  const d = picks.includes('deep');
  const b = picks.includes('burst');
  const suggested = d && b ? 'focused' : d ? 'deep' : 'classic';

  const toggle = k => setPicks(p => (p.includes(k) ? p.filter(x => x !== k) : [...p, k]));
  const next = () => {
    setStyle(suggested);
    setStep(2);
  };
  const finish = () => {
    setRhythm(style);
    setPrefs(picks);
    setStep(3);
  };

  useEffect(() => {
    if (step !== 3) return;
    const id = setTimeout(done, 1800);
    return () => clearTimeout(id);
  }, [step, done]);

  return (
    <>
      <LiquidBackdrop cls="fixed inset-0 -z-10" wash={0.4} />
      {step === 3 ? (
        <main className="relative max-w-xl mx-auto px-4 sm:px-6 pb-20 text-center fadeup">
          <div
            className="glow"
            style={{
              width: 340,
              height: 260,
              top: 20,
              left: '50%',
              marginLeft: -170,
              background: '#8a8a45',
              opacity: 0.45,
            }}
          />
          <div className="relative w-52 mx-auto" style={{ aspectRatio: '200/190' }}>
            <Cat mood="awake" />
          </div>
          <h1 className="relative disp text-4xl sm:text-5xl mt-4">Laci is ready for you!</h1>
          <p className="relative text-sm mt-3" style={{ color: 'var(--muted)' }}>
            Your {RHYTHMS_DESC[style]} rhythm is now your timer default.
          </p>
          <button className="relative lime px-8 py-3 text-sm mt-7" onClick={done}>
            Go to Focus Hub
          </button>
        </main>
      ) : (
        <main className="max-w-2xl mx-auto px-4 sm:px-6 pb-20">
          <div
            className="flex items-center gap-3 max-w-xs mx-auto mb-6"
            role="progressbar"
            aria-valuemin={1}
            aria-valuemax={2}
            aria-valuenow={step}
            aria-label={'Step ' + step + ' of 2'}
          >
            {[1, 2].map(i => (
              <div
                key={i}
                className="h-1.5 flex-1 rounded-full transition-all duration-500"
                style={{
                  background: i <= step ? 'var(--lime)' : '#2a1a24',
                  boxShadow: i <= step ? '0 0 10px rgba(169,189,79,.5)' : 'none',
                }}
              />
            ))}
            <span className="text-xs whitespace-nowrap" style={{ color: 'var(--muted)' }}>
              Step {step} of 2
            </span>
          </div>

          <div key={step} className="fadeup card p-6 sm:p-9" style={{ borderRadius: 30 }}>
            {step === 1 ? (
              <>
                <h1 className="disp text-3xl sm:text-4xl">How do you learn best?</h1>
                <p className="text-sm mt-2" style={{ color: 'var(--muted)' }}>
                  Select any that describe you — this helps us suggest the right timer for you.
                </p>
                <div className="grid sm:grid-cols-2 gap-3 mt-7" role="group" aria-label="Learning preferences">
                  {LEARN_OPTIONS.map(({ id, label, Icon }) => {
                    const isSelected = picks.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        role="checkbox"
                        aria-checked={isSelected}
                        onClick={() => toggle(id)}
                        className="flex items-center gap-3 text-left rounded-2xl px-4 py-3.5 transition"
                        style={{
                          background: isSelected ? 'rgba(169,189,79,.12)' : 'rgba(21,11,18,.5)',
                          border: '1px solid ' + (isSelected ? 'var(--lime)' : 'var(--line)'),
                          boxShadow: isSelected ? '0 0 22px rgba(169,189,79,.2)' : 'none',
                        }}
                      >
                        <Icon className="w-5 h-5 shrink-0" style={{ color: isSelected ? 'var(--lime)' : 'var(--muted)' }} />
                        <span className="flex-1 text-sm">{label}</span>
                        <span
                          className="w-5 h-5 rounded-md flex items-center justify-center text-xs font-bold"
                          style={{
                            background: isSelected ? 'var(--lime)' : 'transparent',
                            border: '1px solid ' + (isSelected ? 'var(--lime)' : '#5a4a46'),
                            color: 'var(--ink)',
                          }}
                        >
                          {isSelected ? '✓' : ''}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between mt-8">
                  <button className="text-sm px-2 py-2" style={{ color: 'var(--muted)' }} onClick={next}>
                    Skip
                  </button>
                  <button
                    className="lime px-8 py-3 text-sm disabled:opacity-40 disabled:cursor-not-allowed"
                    disabled={!picks.length}
                    onClick={next}
                  >
                    Continue
                  </button>
                </div>
              </>
            ) : (
              <>
                <h1 className="disp text-3xl sm:text-4xl">Choose your study style.</h1>
                <p className="text-sm mt-2" style={{ color: 'var(--muted)' }}>
                  You can always change this later in Settings.
                </p>
                <div className="grid sm:grid-cols-3 gap-3 mt-7" role="radiogroup" aria-label="Study style">
                  {OB_STYLES.map(({ id, title, focusTime, breakTime, description }) => {
                    const isSelected = style === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setStyle(id)}
                        className="text-left rounded-2xl p-4 transition relative"
                        style={{
                          background: isSelected ? 'rgba(169,189,79,.12)' : 'rgba(21,11,18,.5)',
                          border: '1px solid ' + (isSelected ? 'var(--lime)' : 'var(--line)'),
                          boxShadow: isSelected ? '0 0 26px rgba(169,189,79,.28)' : 'none',
                        }}
                      >
                        <div className="disp text-xl" style={{ color: isSelected ? 'var(--lime)' : 'var(--cream)' }}>
                          {title}
                        </div>
                        <div className="text-sm mt-3">{focusTime}</div>
                        <div className="text-sm" style={{ color: 'var(--muted)' }}>
                          {breakTime}
                        </div>
                        <div className="text-xs mt-3 leading-relaxed" style={{ color: 'var(--muted)' }}>
                          {description}
                        </div>
                        {picks.length > 0 && id === suggested && (
                          <div className="text-[10px] mt-3 font-semibold" style={{ color: 'var(--lime)' }}>
                            Suggested for you
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between mt-8">
                  <button className="pill px-6 py-3 text-sm" onClick={() => setStep(1)}>
                    Back
                  </button>
                  <button className="lime px-8 py-3 text-sm" onClick={finish}>
                    Continue
                  </button>
                </div>
              </>
            )}
          </div>
        </main>
      )}
    </>
  );
}