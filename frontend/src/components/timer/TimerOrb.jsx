import './TimerOrb.css';

// show the timer centrepiece: a large dark circle with the countdown;
// the page background draws the liquid itself (see FocusHub): it reads this
// element's position through `discRef` and makes the liquid stream out of its edge
//
// props
// - time        formatted time, e.g. "24:59"
// - phaseLabel  small text above the time ("Focus" / "Break")
// - label       small text under the time (subject, break message)
// - discRef     ref attached to the circle, read by the liquid background
export default function TimerOrb({ time, phaseLabel, label, discRef }) {
  return (
    <div ref={discRef} className="timer-orb">
      <div className="timer-orb__phase">{phaseLabel}</div>
      <div className="timer-orb__time disp" role="timer" aria-live="off" data-cy="timer-time">
        {time}
      </div>
      <div className="timer-orb__label">{label}</div>
    </div>
  );
}