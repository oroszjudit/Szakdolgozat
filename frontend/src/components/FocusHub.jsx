import { useCallback, useEffect, useRef, useState } from 'react';
import { Pencil } from 'lucide-react';
import EmptyState from './EmptyState';
import CatStage from './sanctuary/CatStage';
import TimerPanel from './timer/TimerPanel';
import CustomTimerModal from './timer/CustomTimerModal';
import SessionSummaryModal from './timer/SessionSummaryModal';
import { PRESET_MODES, MIN_SESSION_SECONDS, TIMER_STORAGE_KEY, FOCUS_STORAGE_KEY, getMode, modeLabel } from './timer/timerModes';
import { pillStyle } from './ui/styles';
import { PHASES, useTheme } from '../theme';
import { FluidBackground, FluidCard } from './fluid';
import { useToast } from '../toast';
import { useI18n } from '../i18n';
import { loadJSON, saveJSON } from '../lib/storage';
import { GENERAL_SUBJECT, subjectName } from '../lib/subjects';
import { dayStreak, sessionsOnDay, sumSeconds } from '../lib/stats';
import { continuousFocusSeconds, isLateNight, LONG_STUDY_SECONDS } from '../lib/health';
import { computeMood } from '../lib/mood';
import { fishEarned, minutesToNextFish, unitsTowardFish } from '../lib/feeding';
import { baseAnimation } from './cat3d/catAnimation';
import useStudyCat from './cat3d/useStudyCat';
import usePrefersReducedMotion from '../motion/usePrefersReducedMotion';
import { playPurr } from '../lib/alerts';
import './timer/timer.css';

// tell whether a session was started and not yet finished or reset (e.g. before a reload)
function sessionInProgress() {
  const timer = loadJSON(TIMER_STORAGE_KEY, null);
  if (!timer) return false;
  if (timer.running || timer.phase === PHASES.REST) return true;
  return timer.focusSeconds === 0 ? timer.seconds > 0 : timer.seconds < timer.focusSeconds;
}

// start the Study page from the default rhythm set in Settings,
// except when a session is in progress: that keeps its own mode, so it is not lost
function initialModeKey(rhythm, customTimer) {
  const savedKey = loadJSON(FOCUS_STORAGE_KEY, {}).modeKey;
  const key = sessionInProgress() && savedKey ? savedKey : rhythm;
  if (key === 'custom') return customTimer ? 'custom' : 'classic';
  return PRESET_MODES[key] ? key : 'classic';
}

export default function FocusHub({
  subjects,
  rhythm,
  customTimer,
  setCustomTimer,
  catName,
  sessions,
  feeds = [],
  preferences,
  equipped,
  fur,
  onSessionComplete,
  onSessionActiveChange,
  go,
}) {
  const { showToast } = useToast();
  const { t } = useI18n();
  const [modeKey, setModeKey] = useState(() => initialModeKey(rhythm, customTimer));
  const [subject, setSubject] = useState(() => loadJSON(FOCUS_STORAGE_KEY, {}).subject || subjects[0] || GENERAL_SUBJECT);
  const [editingCustom, setEditingCustom] = useState(false);
  const [summary, setSummary] = useState(null);
  const [sessionActive, setSessionActive] = useState(false); // subject is locked while true
  const handleActiveChange = useCallback(
    active => {
      setSessionActive(active);
      onSessionActiveChange?.(active); // lock the navbar logo while a session runs
    },
    [onSessionActiveChange],
  );
  const discRef = useRef(null); // the timer circle; the liquid streams out of its edge
  const [timerRunning, setTimerRunning] = useState(false); // liquid moves only while the clock ticks
  const [waveStart, setWaveStart] = useState(null); // send a start wave from the circle to the page edges
  const handleFreshStart = useCallback(() => setWaveStart(performance.now()), []);

  const { phase } = useTheme();
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => saveJSON(FOCUS_STORAGE_KEY, { modeKey, subject }), [modeKey, subject]);

  const mode = getMode(modeKey, customTimer);
  const resumedRef = useRef(sessionInProgress()); // checked once, when the page opens

  // let useStudyCat run the cat's routine during a session (wave, walk around,
  // lie down, check in, react); outside of it the mood and the time of day decide
  const studyCat = useStudyCat({
    running: timerRunning,
    sessionActive,
    focusSeconds: mode.focus * 60,
    reducedMotion,
    resumed: resumedRef.current,
    resting: phase === PHASES.REST,
  });
  const catBase =
    studyCat.cat.base ??
    baseAnimation({
      resting: phase === PHASES.REST,
      focusing: timerRunning,
      late: preferences.late && isLateNight(new Date(), preferences.chronotype),
      moodKey: computeMood(sessions, new Date(), feeds).key,
    });
  // keep the stored name (saved with the session); subjectName() gives the text to show
  const activeSubject = subjects.includes(subject) ? subject : subjects[0] || GENERAL_SUBJECT;

  function handleSessionEnd(seconds, breakMinutes = mode.break) {
    if (seconds < MIN_SESSION_SECONDS) {
      showToast(t('focus.toast.tooShort'));
      return;
    }
    const session = {
      id: Date.now(),
      subject: activeSubject,
      seconds,
      mode: mode.name,
      endedAt: new Date().toISOString(),
    };
    onSessionComplete(session);
    // count the fish from focus time (25 min = 1), so a session can bring 0, 1 or more
    const after = [...sessions, session];
    setSummary({ ...session, breakMinutes, fish: fishEarned(after) - fishEarned(sessions), minutesToNext: minutesToNextFish(after) });

    // make the cat faint after 2+ hours of focus without a real rest (a 20+ minute gap)
    if (preferences.long && continuousFocusSeconds(after) >= LONG_STUDY_SECONDS) {
      showToast(t('focus.toast.twoHours', { catName }), { tone: 'rest', duration: 8000 });
      studyCat.sessionDone(true);
    } else {
      studyCat.sessionDone(false);
    }
  }

  function saveCustom(values) {
    setCustomTimer(values);
    setModeKey('custom');
    setEditingCustom(false);
    showToast(t('focus.toast.customSaved', { focus: values.focus, rest: values.break }), { tone: 'success' });
  }

  return (
    // fill the area behind the navigation bar with the liquid too (-mt-24 / pt-24)
    <div className="relative overflow-hidden -mt-24 pt-24 pb-32">
      {/* spread the liquid across the whole page: still while idle; while a session runs it moves and streams out of the timer circle, and a fresh start sends a wave from the circle edge out to the page edges */}
      <FluidBackground
        className="study-fluid absolute inset-0"
        discRef={discRef}
        active={timerRunning}
        flow={sessionActive}
        waveStart={waveStart}
        interactive
        curtain={timerRunning ? 0.3 : 0.45}
      />

      {/* align to the top with a fixed padding, so the gap below the navigation is the same on every screen */}
      <main
        data-cy="study-page"
        className="page-enter relative z-10 mx-auto px-4 sm:px-6 pt-8 min-h-[calc(100vh-150px)] flex flex-col items-center"
        style={{ width: 'min(96vw, 1680px)' }}
      >
        {/* choose the timer mode; locked during a session, so a running session is never lost */}
        <div className="flex flex-wrap justify-center items-center gap-2" role="radiogroup" aria-label={t('focus.modeGroup')} title={sessionActive ? t('focus.modeLocked') : undefined}>
          {Object.entries(PRESET_MODES).map(([key, preset]) => {
            const isSelected = modeKey === key;
            return (
              <FluidCard
                key={key}
                as="button"
                type="button"
                role="radio"
                aria-checked={isSelected}
                selected={isSelected}
                disabled={sessionActive && !isSelected}
                onClick={() => setModeKey(key)}
                data-cy={`mode-${key}`}
                className="pill px-4 py-2 text-sm disabled:cursor-not-allowed"
                style={{ ...pillStyle(isSelected), opacity: sessionActive && !isSelected ? 0.35 : 1 }}
                curtain={0.4}
              >
                {modeLabel(preset, t)}
              </FluidCard>
            );
          })}

          {customTimer ? (
            <span className="flex items-center gap-2">
              <FluidCard
                as="button"
                type="button"
                role="radio"
                aria-checked={modeKey === 'custom'}
                selected={modeKey === 'custom'}
                disabled={sessionActive && modeKey !== 'custom'}
                onClick={() => setModeKey('custom')}
                data-cy="mode-custom"
                className="pill px-4 py-2 text-sm disabled:cursor-not-allowed"
                style={{ ...pillStyle(modeKey === 'custom'), opacity: sessionActive && modeKey !== 'custom' ? 0.35 : 1 }}
                curtain={0.4}
              >
                {modeLabel(getMode('custom', customTimer), t)}
              </FluidCard>
              <button
                type="button"
                className="solid-pill w-9 h-9 flex items-center justify-center disabled:opacity-35 disabled:cursor-not-allowed"
                aria-label={t('focus.editCustom')}
                data-cy="mode-edit-custom"
                disabled={sessionActive}
                onClick={() => setEditingCustom(true)}
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </span>
          ) : (
            <FluidCard
              as="button"
              type="button"
              onClick={() => setEditingCustom(true)}
              disabled={sessionActive}
              data-cy="mode-add-custom"
              className="pill px-4 py-2 text-sm disabled:cursor-not-allowed"
              style={{ ...pillStyle(false), borderStyle: 'dashed', opacity: sessionActive ? 0.35 : 1 }}
              curtain={0.4}
            >
              {t('focus.addCustom')}
            </FluidCard>
          )}
        </div>

        <div className="mb-10">
          <TimerPanel
            key={`${modeKey}-${mode.focus}-${mode.break}`}
            mode={mode}
            subjectLabel={subjectName(activeSubject, t)}
            catName={catName}
            preferences={preferences}
            onSessionEnd={handleSessionEnd}
            onActiveChange={handleActiveChange}
            onRunningChange={setTimerRunning}
            onFreshStart={handleFreshStart}
            discRef={discRef}
            onReset={studyCat.reset}
            onOverwork={studyCat.overwork}
            fishUnitsSaved={unitsTowardFish(sessions)}
          />
        </div>

        {/* lock the subject once a session has started, so the session is saved under one subject */}
        {subjects.length > 0 ? (
          <div className="flex flex-col items-center gap-2">
            <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label={t('common.subject')}>
              {subjects.map(x => {
                const isSelected = activeSubject === x;
                return (
                  <button
                    key={x}
                    role="radio"
                    aria-checked={isSelected}
                    disabled={sessionActive && !isSelected}
                    onClick={() => setSubject(x)}
                    data-cy="subject"
                    className="text-base px-2 py-1 transition-colors disabled:cursor-not-allowed"
                    style={{
                      color: isSelected ? 'var(--lime)' : 'var(--muted)',
                      fontWeight: isSelected ? 600 : 400,
                      opacity: sessionActive && !isSelected ? 0.35 : 1,
                    }}
                  >
                    {subjectName(x, t)}
                  </button>
                );
              })}
            </div>
            {/* always keep this line's space, so the layout does not jump on start */}
            <p className="text-xs min-h-[1.25rem]" style={{ color: 'var(--muted)' }}>
              {sessionActive ? t('focus.subjectLocked') : ''}
            </p>
          </div>
        ) : (
          <EmptyState
            compact
            title={t('focus.noSubjects.title')}
            description={t('focus.noSubjects.text')}
            action={{ label: t('focus.noSubjects.action'), onClick: () => go('settings') }}
          />
        )}

        {/* show the companion; its box slides when the cat walks (see useStudyCat) and never blocks clicks on the timer */}
        <aside
          className="pointer-events-none relative lg:absolute lg:right-[2%] lg:bottom-10 mt-12 lg:mt-0 w-[22rem] lg:w-[28rem] flex flex-col items-center"
          style={studyCat.boxStyle}
        >
          <div className="pointer-events-auto w-full">
          <CatStage
            equipped={equipped}
            catName={catName}
            fur={fur}
            onPet={() => studyCat.pet() && preferences.purr && playPurr('petted')}
            base={catBase}
            reaction={studyCat.cat.reaction}
            loopBase={studyCat.cat.loopBase}
            facing={studyCat.cat.facing}
            lookAtPointer={studyCat.cat.lookAtPointer}
          />
          </div>
        </aside>
      </main>

      {editingCustom && <CustomTimerModal initial={customTimer} onSave={saveCustom} onClose={() => setEditingCustom(false)} />}

      {summary && (
        <SessionSummaryModal
          session={summary}
          catName={catName}
          todaySeconds={sumSeconds(sessionsOnDay(sessions, new Date()))}
          streak={dayStreak(sessions)}
          breakMinutes={summary.breakMinutes}
          onClose={() => setSummary(null)}
        />
      )}
    </div>
  );
}