import { useCallback, useEffect, useRef, useState } from 'react';
import { makeReaction } from './catAnimation';

// run the cat's "choreography" on the Study page
//
// 1. the page opens: the cat waves, then waits (Idle)
// 2. a session starts: it gets excited (Happy), looks around (eyes follow
//    the mouse) and waves, then walks out of the picture to the right, comes walking
//    in again from the left edge of the page to the left side of the timer, and sits down there
// 3. while you study it sits and looks around (its eyes follow the mouse),
//    and now and then waves or is happy; it takes a few short naps at set points of the
//    focus block (napsFor), then wakes up and keeps you company again;
//    a paused timer pauses the cat's clock too
// 4. the block ends: it walks out on the left, comes back in from the right
//    to its usual place, and is happy (or faints dramatically after 2+ hours);
//    stopped very early: confused; started / paused too often: annoyed
//
// returns the props for the cat (base, reaction, loopBase, facing,
// lookAtPointer), the CSS position of its box, and event handlers

const HAPPY_MS = 3600; // the happy clip (about 3.5 s) plays to its end before walking
const WALK_MS = 3000; // one walk: out of the picture, or in again (same speed both ways)
const EARLY_STOP_SECONDS = 60; // reset before this (or 10% of the block): confused
const TOO_MANY_TOGGLES = 6; // start/pause changes in one session: annoyed
const FLOW_NOMINAL_SECONDS = 25 * 60; // Flow has no length; naps use this
const GREET_LOOK_MS = 1500; // after the happy jump: looks around this long, then waves
const WAVE_MS = 3500; // the wave clip, before setting off
const WAVE_EVERY = [40, 80]; // seconds between two little reactions at the spot (random)

// start the short naps at these parts of the focus block, by its length
function napsFor(totalSeconds) {
  if (totalSeconds > 10 * 60) return [0.23, 0.48, 0.68];
  if (totalSeconds >= 5 * 60) return [0.3, 0.65];
  return [0.5];
}

// make one nap short: about 6% of the block, 20 s – 2 min
const napSecondsFor = totalSeconds => Math.round(Math.min(120, Math.max(20, totalSeconds * 0.06)));

const nextWaveIn = () => WAVE_EVERY[0] + Math.random() * (WAVE_EVERY[1] - WAVE_EVERY[0]);

// place the cat's box (normally at the bottom right of the page)
// - home: its usual place
// - outRight / outLeft: just outside the page edges (the page hides overflow)
// - spot: the study place at the left side of the page
// walking moves linearly; jumps between the two outside spots are instant (unseen)
const PLACES = {
  home: 'translateX(0)',
  outRight: 'translateX(32rem)',
  outLeft: 'translateX(calc(-100vw - 4rem))',
  spot: 'translateX(calc(-100vw + 28rem + 6vw))',
};
const boxStyleOf = ({ place, instant }) => ({
  transform: PLACES[place],
  transition: instant ? 'none' : `transform ${WALK_MS}ms linear`,
});

// - resumed: a session was already in progress when the page opened (reload or page change);
//   then the cat goes straight to its place instead of playing the start routine again
// - resting: the timer is in a break
export default function useStudyCat({ running, sessionActive, focusSeconds, reducedMotion, resumed = false, resting = false }) {
  const [base, setBase] = useState(null); // null = let the page decide (mood, late night)
  const [reaction, setReaction] = useState(() => makeReaction('greet'));
  const [loopBase, setLoopBase] = useState(false);
  const [facing, setFacing] = useState('front');
  const [position, setPositionState] = useState({ place: 'home', instant: false });
  // keep the latest place in a ref, so handlers called from older renders never walk from a wrong place
  const placeRef = useRef('home');
  placeRef.current = position.place;
  const walkTo = place => setPositionState({ place, instant: false });
  const jumpTo = place => setPositionState({ place, instant: true });

  // jump unseen to one page edge, then walk in to `to`; the walk only starts
  // after the browser has really drawn the jump (two animation frames), so the
  // jump never turns into a slide across the page; `onArrive` runs at the end
  const pendingWalk = useRef(null);
  const jumpThenWalk = (from, to, onArrive) => {
    pendingWalk.current = { to, onArrive };
    jumpTo(from);
  };
  useEffect(() => {
    const walk = pendingWalk.current;
    if (!position.instant || !walk) return undefined;
    pendingWalk.current = null;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        setLoopBase(true);
        setBase('Walk'); // still walking (nothing may have replaced it meanwhile)
        walkTo(walk.to);
        later(WALK_MS, walk.onArrive);
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [position]); // eslint-disable-line react-hooks/exhaustive-deps

  const timers = useRef([]);
  const seated = useRef(false); // sitting at its spot, awake or napping
  const napUntil = useRef(null); // focus second the current nap ends (null = awake)
  const elapsed = useRef(0); // focus seconds in this session
  const napsDone = useRef(new Set());
  const nextWave = useRef(0);
  const toggles = useRef(0);
  const doneOrReset = useRef(false); // the session ended through sessionDone / reset

  const later = (ms, fn) => timers.current.push(setTimeout(fn, ms));
  const clearAll = () => {
    pendingWalk.current = null;
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clearAll, []);

  // go back to normal, facing the user (the page decides the pose)
  const settle = useCallback(nextBase => {
    clearAll();
    seated.current = false;
    napUntil.current = null;
    setLoopBase(false);
    setFacing('front');
    setBase(nextBase);
  }, []);

  // sit at the spot, awake, looking around
  const sitAwake = () => {
    seated.current = true;
    napUntil.current = null;
    setLoopBase(false);
    setFacing('front');
    setBase('Idle');
    nextWave.current = elapsed.current + nextWaveIn();
  };

  // start a new session: get excited, stand up, walk out right, in from the left, sit down
  const startRoutine = () => {
    clearAll();
    elapsed.current = 0;
    napsDone.current = new Set();
    napUntil.current = null;
    seated.current = false;
    toggles.current = 0;
    doneOrReset.current = false;
    setBase('Idle'); // stand up if it was lying
    setReaction(makeReaction('pet')); // Happy
    if (reducedMotion) {
      later(HAPPY_MS, sitAwake);
      return;
    }
    // look around for a moment, then wave
    later(HAPPY_MS + GREET_LOOK_MS, () => setReaction(makeReaction('greet')));
    const setOff = HAPPY_MS + GREET_LOOK_MS + WAVE_MS;
    later(setOff, () => {
      setFacing('right');
      setLoopBase(true);
      setBase('Walk');
      walkTo('outRight');
    });
    // jump unseen to just outside the left edge, then walk in to the spot
    later(setOff + WALK_MS, () => {
      setFacing('right');
      jumpThenWalk('outLeft', 'spot', sitAwake);
    });
  };

  // walk back to the usual place (out on the left, in from the right), then do `then`
  const walkHome = then => {
    clearAll();
    seated.current = false;
    napUntil.current = null;
    if (placeRef.current === 'home' || reducedMotion) {
      jumpTo('home');
      setLoopBase(false);
      setFacing('front');
      then();
      return;
    }
    // stopped while walking out on the right: turn back and walk straight home,
    // never slide across the whole page to the other edge
    if (placeRef.current === 'outRight') {
      setFacing('left');
      setLoopBase(true);
      setBase('Walk');
      walkTo('home');
      later(WALK_MS, () => {
        setLoopBase(false);
        setFacing('front');
        then();
      });
      return;
    }
    setFacing('left');
    setLoopBase(true);
    setBase('Walk');
    walkTo('outLeft');
    later(WALK_MS, () =>
      jumpThenWalk('outRight', 'home', () => {
        setLoopBase(false);
        setFacing('front');
        then();
      }),
    );
  };

  // react to the session's start and end, seen from the timer state
  const wasActive = useRef(sessionActive);
  const resuming = useRef(resumed);
  useEffect(() => {
    if (sessionActive && !wasActive.current && resuming.current) {
      // continue a running session quietly: no excitement, no walk across the page
      resuming.current = false;
      clearAll();
      elapsed.current = 0;
      napsDone.current = new Set();
      toggles.current = 0;
      if (resting) {
        doneOrReset.current = true; // the block is over, the break belongs to the home place
        jumpTo('home');
        settle(null);
      } else {
        doneOrReset.current = false;
        jumpTo('spot');
        sitAwake();
      }
    } else if (sessionActive && !wasActive.current) startRoutine();
    if (!sessionActive && wasActive.current && !doneOrReset.current) walkHome(() => settle(null));
    wasActive.current = sessionActive;
  }, [sessionActive]); // eslint-disable-line react-hooks/exhaustive-deps

  // count the start/pause changes; too many in one session make the cat annoyed
  const wasRunning = useRef(running);
  useEffect(() => {
    if (sessionActive && running !== wasRunning.current) {
      toggles.current += 1;
      if (toggles.current >= TOO_MANY_TOGGLES) {
        toggles.current = 0;
        setReaction(makeReaction('reset')); // Annoyed
      }
    }
    wasRunning.current = running;
  }, [running, sessionActive]);

  // take short naps at set points of the focus time, wake up after them, wave in between
  useEffect(() => {
    if (!running) return undefined;
    const total = focusSeconds > 0 ? focusSeconds : FLOW_NOMINAL_SECONDS;
    const naps = napsFor(total);
    const id = setInterval(() => {
      elapsed.current += 1;
      if (!seated.current) return; // still walking to its spot

      if (napUntil.current !== null) {
        if (elapsed.current >= napUntil.current) sitAwake(); // the nap is over
        return;
      }

      const due = naps.find(p => !napsDone.current.has(p) && elapsed.current >= p * total);
      if (due !== undefined) {
        napsDone.current.add(due);
        napUntil.current = elapsed.current + napSecondsFor(total);
        setBase('Sleeping');
        return;
      }

      if (!reducedMotion && elapsed.current >= nextWave.current) {
        nextWave.current = elapsed.current + nextWaveIn();
        setReaction(makeReaction(Math.random() < 0.5 ? 'greet' : 'pet')); // Wave or Happy
      }
    }, 1000);
    return () => clearInterval(id);
  }, [running, focusSeconds]); // eslint-disable-line react-hooks/exhaustive-deps

  // finish the focus block (overworked: 2+ hours without a real break)
  const sessionDone = overworked => {
    doneOrReset.current = true;
    walkHome(() => {
      settle(null);
      setReaction(makeReaction(overworked ? 'overworked' : 'sessionDone'));
    });
  };

  // react to a reset of a started session: very early = confused
  const reset = () => {
    doneOrReset.current = true;
    const total = focusSeconds > 0 ? focusSeconds : FLOW_NOMINAL_SECONDS;
    const early = elapsed.current < Math.max(EARLY_STOP_SECONDS, total * 0.1);
    walkHome(() => {
      settle(null);
      if (early) setReaction({ name: 'Confused', id: `early-${Date.now()}` });
    });
  };

  // be happy when the user clicks the cat (not while it walks); a click wakes it from a nap;
  // tell the caller whether the cat reacted, so the purr only plays then
  const pet = () => {
    if (base === 'Walk') return false;
    if (napUntil.current !== null) sitAwake();
    setReaction(makeReaction('pet'));
    return true;
  };

  // faint at the 2-hour Flow nudge
  const overwork = () => {
    clearAll();
    setLoopBase(false);
    setFacing('front');
    seated.current = false;
    napUntil.current = null;
    setBase(null);
    setReaction(makeReaction('overworked'));
  };

  return {
    // let the eyes follow the mouse whenever the current clip allows it (CatScene decides)
    cat: { base, reaction, loopBase, facing, lookAtPointer: true },
    boxStyle: boxStyleOf(position),
    sessionDone,
    reset,
    overwork,
    pet,
  };
}