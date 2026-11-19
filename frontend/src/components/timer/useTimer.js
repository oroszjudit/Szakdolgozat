import { useEffect, useRef, useState } from 'react';
import { PHASES } from '../../theme';
import { loadJSON, saveJSON } from '../../lib/storage';

const TICK_MS = 250; // how often the display updates

// restore a saved timer if it belongs to the same mode (same lengths);
// time is stored as a timestamp, so a running timer continues correctly
// after a reload, even if time has passed in between
function restore(storageKey, focusSeconds, breakSeconds) {
  const saved = storageKey ? loadJSON(storageKey, null) : null;
  if (!saved || saved.focusSeconds !== focusSeconds || saved.breakSeconds !== breakSeconds) return null;
  if (!saved.running) return saved;

  const now = Date.now();
  const countingUp = focusSeconds === 0 && saved.phase === PHASES.FOCUS;
  const seconds = countingUp
    ? Math.floor((now - saved.anchor) / 1000)
    : Math.max(0, Math.ceil((saved.anchor - now) / 1000));
  return { ...saved, seconds };
}

// run the timer as a state machine: focus -> break -> focus
//
// measure time against timestamps (Date.now()), not by counting ticks,
// so it stays accurate when the browser slows down background tabs
// - countdown: `anchor` is the moment the current phase ends
// - flow (count up): `anchor` is the moment the session (virtually) started
//
// long break (Pomodoro): after every `longEvery` focus rounds the break is
// `longBreakSeconds` instead of `breakSeconds` (25/5 four times, then 15);
// the finished rounds are counted in `round`, and a reset starts the count again
//
// params
// - focusSeconds  focus length; 0 = open Flow session (counts up, no break)
// - breakSeconds  break length after each focus block
// - longBreakSeconds, longEvery  optional long break (0 = none)
// - onFocusEnd(seconds, breakSeconds)  a focus block finished (save the session);
//                                      the second value is the break that starts now
// - onBreakEnd(skipped)  a break finished or was skipped
// - storageKey    optional localStorage key: survive page reloads
export default function useTimer({ focusSeconds, breakSeconds, longBreakSeconds = 0, longEvery = 0, onFocusEnd, onBreakEnd, storageKey = null }) {
  const isFlow = focusSeconds === 0;
  const [initial] = useState(() => restore(storageKey, focusSeconds, breakSeconds));
  const [phase, setPhase] = useState(initial?.phase ?? PHASES.FOCUS);
  const [running, setRunning] = useState(initial?.running ?? false);
  const [seconds, setSeconds] = useState(initial?.seconds ?? focusSeconds);
  const [round, setRound] = useState(initial?.round ?? 0); // focus rounds finished in this cycle
  const anchor = useRef(initial?.anchor ?? 0);

  // always call the latest callbacks without restarting the interval
  const callbacks = useRef({ onFocusEnd, onBreakEnd });
  useEffect(() => {
    callbacks.current = { onFocusEnd, onBreakEnd };
  });

  // save the state, so a reload can continue the session
  useEffect(() => {
    if (storageKey) saveJSON(storageKey, { focusSeconds, breakSeconds, phase, running, seconds, round, anchor: anchor.current });
  }, [storageKey, focusSeconds, breakSeconds, phase, running, seconds, round]);

  const countingUp = isFlow && phase === PHASES.FOCUS;

  // find the break that follows the focus round number `finished` (1, 2, 3 …)
  const breakAfter = finished => (longEvery > 0 && longBreakSeconds > 0 && finished % longEvery === 0 ? longBreakSeconds : breakSeconds);

  useEffect(() => {
    if (!running) return;

    const id = setInterval(() => {
      const now = Date.now();

      if (countingUp) {
        setSeconds(Math.floor((now - anchor.current) / 1000));
        return;
      }

      const left = Math.max(0, Math.ceil((anchor.current - now) / 1000));
      setSeconds(left);
      if (left > 0) return;

      if (phase === PHASES.FOCUS) {
        // report the finished focus, then start the (short or long) break automatically
        const finished = round + 1;
        const pause = breakAfter(finished);
        setRound(longEvery > 0 ? finished % longEvery : finished); // start the count again after a long break
        callbacks.current.onFocusEnd(focusSeconds, pause);
        if (pause > 0) {
          anchor.current = now + pause * 1000;
          setPhase(PHASES.REST);
          setSeconds(pause);
        } else {
          setRunning(false);
          setSeconds(focusSeconds);
        }
      } else {
        // go back to focus after the break and wait for the user to start
        callbacks.current.onBreakEnd(false);
        setPhase(PHASES.FOCUS);
        setRunning(false);
        setSeconds(focusSeconds);
      }
    }, TICK_MS);

    return () => clearInterval(id);
  }, [running, countingUp, phase, focusSeconds, breakSeconds, round]); // eslint-disable-line react-hooks/exhaustive-deps

  function start() {
    anchor.current = countingUp ? Date.now() - seconds * 1000 : Date.now() + seconds * 1000;
    setRunning(true);
  }

  function pause() {
    setRunning(false);
  }

  // go back to a fresh focus block (keepRound: the Pomodoro count goes on, e.g. after a skipped break)
  function reset(keepRound = false) {
    setRunning(false);
    setPhase(PHASES.FOCUS);
    setSeconds(focusSeconds);
    if (!keepRound) setRound(0);
  }

  // end the open Flow session and save it
  function finish() {
    const elapsed = seconds;
    reset();
    if (elapsed > 0) callbacks.current.onFocusEnd(elapsed, 0);
  }

  function skipBreak() {
    reset(true);
    callbacks.current.onBreakEnd(true);
  }

  const hasStarted = isFlow ? seconds > 0 : phase === PHASES.REST || seconds < focusSeconds;

  return { phase, seconds, running, isFlow, hasStarted, round, start, pause, reset: () => reset(), finish, skipBreak };
}