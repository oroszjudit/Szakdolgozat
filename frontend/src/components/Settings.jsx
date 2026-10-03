import React, { useState } from 'react';
import { Flame, PawPrint, Moon, Compass, BookOpen, Sparkles, Lock } from 'lucide-react';
import Cat from './Cat';

const Toggle = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className="relative shrink-0 rounded-full transition-all duration-300"
    style={{
      width: 50,
      height: 28,
      background: checked ? 'linear-gradient(90deg,#7d7a3e,#a9bd4f)' : '#2a1a24',
      boxShadow: checked ? '0 0 18px rgba(169,189,79,.5)' : 'none',
      border: '1px solid var(--line)',
    }}
  >
    <span
      className="absolute top-[3px] rounded-full transition-all duration-300"
      style={{
        width: 20,
        height: 20,
        left: checked ? 26 : 4,
        background: checked ? '#1d1a0c' : '#a5a06a',
      }}
    />
  </button>
);

const HEALTH_SETTINGS = [
  { id: 'late', title: 'Late night gentle reminder (11 PM+)', description: 'Laci yawns and suggests it is time to rest' },
  { id: 'long', title: 'Long session stretch nudge (2h+)', description: 'A soft reminder to stretch after two hours' },
  { id: 'quiet', title: 'Circadian quiet hours', description: 'Dims the app and mutes sounds overnight' },
];

const AUDIO_SETTINGS = [
  { id: 'master', title: 'Master sound', description: 'Turn all Catslock sounds on or off' },
  { id: 'chime', title: 'Session completion chime', description: 'A gentle tone when a session ends' },
  { id: 'react', title: 'Companion reaction sounds', description: "Laci's small purrs and meows" },
];

const RHYTHMS = {
  classic: { label: 'Classic Pomodoro (25/5)', desc: '25 minutes of focus, then a 5 minute break. A steady start for any topic.' },
  focused: { label: 'Focused (45/10)', desc: '45 minutes of focus, then a 10 minute break. Room to get properly into it.' },
  deep: { label: 'Deep Session (90/15)', desc: '90 minutes of focus, then a 15 minute break. For proofs, writing and debugging.' },
  flow: { label: 'Flow', desc: 'No fixed clock. Study until you are ready to stop.' },
};

const ACHIEVEMENTS = [
  { id: 'streak-7', name: 'Week Warrior', Icon: Flame, description: '7 day streak', unlocked: true },
  { id: 'bond-1', name: 'First Bond', Icon: PawPrint, description: 'Finish a session with Laci', unlocked: true },
  { id: 'night-owl', name: 'Night Owl', Icon: Moon, description: 'Study past midnight', unlocked: true },
  { id: 'deep-diver', name: 'Deep Diver', Icon: Compass, description: 'Complete a 50 min deep work block', unlocked: true },
  { id: 'thesis-sprint', name: 'Thesis Sprint', Icon: BookOpen, description: '5 Thesis sessions in a week', unlocked: false },
  { id: 'moonlit-rest', name: 'Moonlit Rest', Icon: Sparkles, description: 'Use quiet hours for 7 nights', unlocked: false },
];

const SettingGroup = ({ title, items, values, onToggle }) => (
  <section>
    <div className="disp text-2xl mb-3">{title}</div>
    <div>
      {items.map(({ id, title: itemTitle, description }) => (
        <div key={id} className="flex items-center justify-between gap-6 py-5" style={{ borderTop: '1px solid var(--line)' }}>
          <div>
            <div className="text-sm">{itemTitle}</div>
            <div className="text-xs mt-1" style={{ color: 'var(--muted)' }}>{description}</div>
          </div>
          <Toggle checked={!!values[id]} onChange={val => onToggle(id, val)} label={itemTitle} />
        </div>
      ))}
    </div>
  </section>
);

export default function Settings({ subjects, setSubjects, rhythm, setRhythm, user, onSignOut }) {
  const [preferences, setPreferences] = useState({
    late: true,
    long: true,
    quiet: false,
    master: true,
    chime: true,
    react: true,
  });
  const [newSubject, setNewSubject] = useState('');

  const handleToggle = (key, value) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
  };

  const handleAddSubject = e => {
    e.preventDefault();
    const trimmed = newSubject.trim();
    if (trimmed && !subjects.includes(trimmed)) {
      setSubjects([...subjects, trimmed]);
    }
    setNewSubject('');
  };

  return (
    <div className="pb-32 relative">
      <main className="relative max-w-6xl mx-auto px-4 sm:px-6 mt-4">
        <div className="glow" style={{ width: 420, height: 300, top: 120, right: '5%', background: '#7d7a3e', opacity: 0.25 }} />
        <h1 className="disp text-4xl">Sanctuary & settings</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>Make your study space as gentle as you need it.</p>
        
        {user && (
          <div className="flex flex-wrap items-center gap-3 mt-4 text-sm">
            <span style={{ color: 'var(--muted)' }}>
              Signed in as {user.name} · {user.email}{user.major ? ' · ' + user.major : ''}
            </span>
            <button type="button" className="pill px-4 py-1.5 text-xs" onClick={onSignOut}>Sign out</button>
          </div>
        )}

        <div className="grid lg:grid-cols-[1.3fr_1fr] gap-x-20 gap-y-16 mt-14">
          <div className="flex flex-col gap-14">
            <section>
              <div className="disp text-2xl mb-1">Focus rhythm</div>
              <p className="text-xs mb-4" style={{ color: 'var(--muted)' }}>Your default timer. Change it any time.</p>
              <div role="radiogroup" aria-label="Focus rhythm" className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {Object.entries(RHYTHMS).map(([key, config]) => (
                  <button
                    key={key}
                    type="button"
                    role="radio"
                    aria-checked={rhythm === key}
                    onClick={() => setRhythm(key)}
                    className={'pill px-5 py-3 text-sm ' + (rhythm === key ? 'on' : '')}
                  >
                    {config.label}
                  </button>
                ))}
              </div>
              <p className="text-xs mt-3" style={{ color: 'var(--muted)' }}>{RHYTHMS[rhythm].desc}</p>
            </section>

            <SettingGroup title="Healthy study" items={HEALTH_SETTINGS} values={preferences} onToggle={handleToggle} />
            <SettingGroup title="Audio settings" items={AUDIO_SETTINGS} values={preferences} onToggle={handleToggle} />

            <section>
              <div className="disp text-2xl mb-4">Active subjects</div>
              <div className="flex flex-wrap gap-2.5">
                {subjects.map(subject => (
                  <span
                    key={subject}
                    className="flex items-center gap-2 pl-4 pr-2 py-1.5 rounded-full text-sm"
                    style={{ background: 'rgba(125,122,62,.18)', color: 'var(--cream)' }}
                  >
                    {subject}
                    <button
                      type="button"
                      aria-label={'Remove ' + subject}
                      onClick={() => setSubjects(subjects.filter(s => s !== subject))}
                      className="w-5 h-5 rounded-full text-xs flex items-center justify-center"
                      style={{ background: 'rgba(169,189,79,.2)' }}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <form onSubmit={handleAddSubject} className="mt-6 flex items-center rounded-full pl-5 pr-1.5 py-1.5 max-w-md" style={{ border: '1px solid var(--line)', background: 'rgba(30,17,26,.5)' }}>
                <input
                  value={newSubject}
                  onChange={e => setNewSubject(e.target.value)}
                  placeholder="Add a subject"
                  aria-label="New subject"
                  className="flex-1 min-w-0 bg-transparent py-2 text-sm outline-none"
                  style={{ color: 'var(--cream)' }}
                />
                <button type="submit" className="lime px-5 py-2 text-sm">Add</button>
              </form>
            </section>
          </div>

          <aside className="relative lg:sticky lg:top-8 self-start flex flex-col items-center">
            <div className="glow" style={{ width: 300, height: 240, top: 30, left: '50%', marginLeft: -150, background: '#8a8a45', opacity: 0.4 }} />
            <div className="relative w-64 lg:w-80" style={{ aspectRatio: '200/190' }}>
              <Cat mood="rest" />
            </div>
            <div className="relative disp text-2xl mt-2">Laci</div>
            <div className="relative text-sm mt-1 text-center" style={{ color: '#b7c05c' }}>Curled up, warm and safe.</div>
          </aside>
        </div>

        <section className="mt-24">
          <h2 className="disp text-3xl">Achievements</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--muted)' }}>Milestones you and Laci have reached together.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
            {ACHIEVEMENTS.map(({ id, name, Icon, description, unlocked }) => (
              <div
                key={id}
                className="card p-4 sm:p-5 flex items-start gap-4 relative"
                style={{
                  opacity: unlocked ? 1 : 0.6,
                  borderColor: unlocked ? '#6d7334' : 'var(--line)',
                  boxShadow: unlocked ? '0 0 32px rgba(125,122,62,.25)' : 'none',
                }}
              >
                <div
                  className="w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center"
                  style={{ background: unlocked ? 'rgba(169,189,79,.18)' : '#2a1a24' }}
                >
                  <Icon className="w-7 h-7" style={{ color: unlocked ? 'var(--lime)' : 'var(--muted)' }} />
                </div>
                <div className="min-w-0">
                  <div className="disp text-lg" style={{ color: unlocked ? '#ece7d6' : 'var(--cream)' }}>{name}</div>
                  <div className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--muted)' }}>{description}</div>
                  {unlocked && <div className="text-[11px] mt-2 font-semibold" style={{ color: 'var(--lime)' }}>Unlocked</div>}
                </div>
                {!unlocked && <Lock className="absolute top-4 right-4 w-4 h-4" style={{ color: 'var(--muted)' }} />}
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}