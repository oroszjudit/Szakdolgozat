import './Logo.css';

// draw the CATSLOCK keycap mark
// idle: the caps-lock arrow (a cat head) hangs upside down, no bar, LED off
// locked: the arrow flips up, the bar clicks in from the centre, then the caps LED blinks on;
// unlocking plays it in reverse
//
// `locked` – controlled state (e.g. while a focus session runs);
// without it, hovering the logo plays the animation
export default function Logo({ size = 24, locked, className = '' }) {
  const state = locked === undefined ? '' : locked ? 'is-locked' : 'is-idle';
  return (
    <svg
      className={`catslock-logo ${state} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="26" height="26" rx="7" stroke="currentColor" strokeWidth="2" />
      <circle className="catslock-logo__led" cx="24" cy="8" r="1.1" fill="currentColor" />
      <path
        className="catslock-logo__arrow"
        d="M10.75 17.06 L12.25 11.44 L14.35 13.31 L17.65 13.31 L19.75 11.44 L21.25 17.06 L18.62 17.06 L18.62 20.06 L13.38 20.06 L13.38 17.06 Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <rect className="catslock-logo__bar" x="13.38" y="21.56" width="5.25" height="1.6" rx="0.8" fill="currentColor" />
    </svg>
  );
}