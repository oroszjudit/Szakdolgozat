import { useEffect, useRef } from 'react';
import { Fish } from 'lucide-react';
import { PHASES, useTheme } from '../../theme';
import { useToast } from '../../toast';
import { useI18n } from '../../i18n';
import { playChime, requestNotificationPermission, showNotification } from '../../lib/alerts';
import { isLateNight, isQuietHours, LONG_STUDY_SECONDS } from '../../lib/health';
import { minutesLeftForFish, unitsPerSecond } from '../../lib/feeding';
import { isWeekendDay } from '../../lib/stats';
import useTimer from './useTimer';
import TimerOrb from './TimerOrb';
import { TIMER_STORAGE_KEY } from './timerModes';
import './timer.css';

const BASE_TITLE = 'CATSLOCK';

const formatClock = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

// show the orb with its controls; mount it with a `key` per mode, so switching
// the mode starts a fresh timer
//
// it also takes care of:
// - the liquid phase: switches the theme to "rest" during breaks
// - the tab title: "18:42 – CATSLOCK" while a session is going
// - alerts: meow and desktop notification, following the user's settings
// - the keyboard: Space starts and pauses
//
// props
// - mode          { name, focus, break, longBreak?, longEvery? } in minutes
// - subjectLabel  text shown under the time during focus
// - catName       used in the break text
// - preferences   { chime, notify, late, long, quiet } from Settings, plus chronotype
// - onSessionEnd(seconds, breakMinutes)  a focus block finished; the break that starts now (long after every 4th Pomodoro)
// - onActiveChange(bool)   a session is in progress (started, not yet reset)
// - onRunningChange(bool)  the clock is ticking (false while paused)
// - onFreshStart()         a brand-new focus block was started (not a resume)
// - discRef       ref for the timer circle, used by the page's liquid background
// - onReset()     a started session was reset (the cat is annoyed)
// - onOverwork()  two hours of open Flow focus (the cat faints)
// - fishUnitsSaved  focus already saved towards the next fish, in units (lib/feeding.js)
export default function TimerPanel({
  mode,
  subjectLabel,
  catName,
  preferences,
  onSessionEnd,
  onActiveChange,
  onRunningChange,
  onFreshStart,
  discRef,
  onReset,
  onOverwork,
  fishUnitsSaved = 0,
}) {
  const { setPhase } = useTheme();
  const { showToast } = useToast();
  const { t } = useI18n();

  function alertUser(title, body) {
    const muted = preferences.quiet && isQuietHours(new Date(), preferences.chronotype); // stay silent during the quiet hours
    if (preferences.chime && !muted) playChime();
    if (preferences.notify) showNotification(title, body);
  }

  const timer = useTimer({
    focusSeconds: mode.focus * 60,
    breakSeconds: mode.break * 60,
    longBreakSeconds: (mode.longBreak || 0) * 60,
    longEvery: mode.longEvery || 0,
    storageKey: TIMER_STORAGE_KEY,
    onFocusEnd: (seconds, breakSeconds) => {
      alertUser(t('timer.notify.focusDone'), breakSeconds > 0 ? t('timer.notify.breakTime') : t('timer.notify.niceWork'));
      onSessionEnd(seconds, Math.round(breakSeconds / 60));
    },
    onBreakEnd: skipped => {
      if (!skipped) alertUser(t('timer.notify.breakOver'), t('timer.notify.nextRound'));
      showToast(skipped ? t('timer.toast.breakSkipped') : t('timer.toast.breakOver'), { tone: 'rest' });
    },
  });

  const resting = timer.phase === PHASES.REST;
  const clock = formatClock(timer.seconds);

  // count the minutes until the next fish: what is saved already plus this block so far
  // (weekend minutes are worth more: a fish every 15 minutes instead of 25)
  const now = new Date();
  const focusedNow = resting ? 0 : timer.isFlow ? timer.seconds : mode.focus * 60 - timer.seconds;
  const fishMinutesLeft = minutesLeftForFish(fishUnitsSaved + focusedNow * unitsPerSecond(now), now);
  const weekend = isWeekendDay(now);

  function handleStart() {
    if (preferences.notify) requestNotificationPermission();
    // greet a brand-new focus block (not a resume) with "lock in", the app's catchphrase
    if (!timer.hasStarted) {
      showToast(t('timer.toast.lockedIn', { subject: subjectLabel }), { tone: 'success' });
      onFreshStart();
      // give a gentle late-night reminder (healthy study)
      if (preferences.late && isLateNight(new Date(), preferences.chronotype)) {
        showToast(t('timer.toast.late', { catName }), { tone: 'rest', duration: 6000 });
      }
    }
    timer.start();
  }

  // tell the page when a session is in progress (e.g. to lock the subject),
  // and when the clock is ticking (e.g. to animate the liquid)
  useEffect(() => {
    onActiveChange(timer.hasStarted);
  }, [timer.hasStarted, onActiveChange]);
  useEffect(() => {
    onRunningChange(timer.running);
  }, [timer.running, onRunningChange]);

  // nudge once after 2 hours of focus in Flow, which has no fixed end (healthy study)
  const stretchNudged = useRef(false);
  useEffect(() => {
    if (!timer.isFlow || !preferences.long || stretchNudged.current) return;
    if (timer.running && timer.seconds >= LONG_STUDY_SECONDS) {
      stretchNudged.current = true;
      showToast(t('timer.toast.twoHours', { catName }), { tone: 'rest', duration: 8000 });
      onOverwork?.();
    }
  }, [timer.isFlow, timer.running, timer.seconds, preferences.long, catName, showToast, t, onOverwork]);

  // let the liquid follow the timer phase; restore "focus" when leaving the page
  useEffect(() => {
    setPhase(timer.phase);
  }, [timer.phase, setPhase]);
  useEffect(() => () => setPhase(PHASES.FOCUS), [setPhase]);

  // show the remaining time in the tab title, so it is visible from other tabs
  useEffect(() => {
    document.title = timer.hasStarted ? `${resting ? `${t('timer.break')} ` : ''}${clock} – ${BASE_TITLE}` : BASE_TITLE;
  }, [clock, resting, timer.hasStarted, t]);
  useEffect(
    () => () => {
      document.title = BASE_TITLE;
    },
    [],
  );

  // toggle the timer with Space (ignored while typing, on buttons, or with a modal open)
  const toggle = useRef(null);
  useEffect(() => {
    toggle.current = timer.running ? timer.pause : handleStart;
  });
  useEffect(() => {
    function onKey(e) {
      if (e.code !== 'Space' || e.repeat) return;
      if (e.target.closest('input, textarea, button') || document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      toggle.current();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const label = resting ? t('timer.stretch', { catName }) : subjectLabel + (timer.isFlow ? ` · ${t('timer.openSession')}` : '');

  return (
    <div className="flex flex-col items-center">
      <TimerOrb time={clock} phaseLabel={resting ? t('timer.break') : t('timer.focus')} label={label} discRef={discRef} />

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button className="lime px-10 py-3.5 text-sm min-w-[140px]" onClick={timer.running ? timer.pause : handleStart} data-cy="timer-start">
          {timer.running ? t('timer.pause') : timer.hasStarted ? t('timer.resume') : t('timer.start')}
        </button>

        {resting && (
          <button className="solid-pill px-6 py-3.5 text-sm" onClick={timer.skipBreak} data-cy="timer-skip-break">
            {t('timer.skipBreak')}
          </button>
        )}

        {!resting && timer.isFlow && (
          <button className="solid-pill px-6 py-3.5 text-sm" onClick={timer.finish} disabled={timer.seconds === 0} data-cy="timer-finish">
            {t('timer.finish')}
          </button>
        )}

        {!resting && (
          <button
            className="solid-pill px-6 py-3.5 text-sm"
            onClick={() => {
              onReset?.();
              timer.reset();
            }}
            disabled={!timer.hasStarted}
            data-cy="timer-reset"
          >
            {t('timer.reset')}
          </button>
        )}
      </div>

      {/* show how much focus the next fish still needs (updates while the clock runs) */}
      {!resting && (
        <p className="flex items-center gap-2 text-sm mt-5" style={{ color: 'var(--cream)' }} aria-live="polite">
          <Fish className="w-4 h-4 shrink-0" style={{ color: 'var(--lime)' }} aria-hidden="true" />
          {t(weekend ? 'timer.fishLeftWeekend' : 'timer.fishLeft', { minutes: fishMinutesLeft, catName })}
        </p>
      )}

      <p className="text-sm mt-2" style={{ color: 'var(--muted)' }}>
        {t('timer.spaceHint')}
      </p>
    </div>
  );
}