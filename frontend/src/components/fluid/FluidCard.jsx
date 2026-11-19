import { useEffect, useRef, useState } from 'react';
import FluidBackground from './FluidBackground';

const FADE_OUT_MS = 700; // keep animating while the reveal shrinks (matches fluid.css)

// show an interactive card with a liquid background;
// use it ONLY for clickable elements: the effect signals "you can click this"
//
// the liquid spreads from the point where the mouse entered, follows the
// mouse, and also appears on keyboard focus; with `selected` it stays visible,
// which marks the active choice (and works on touch screens with no hover)
//
// props
// - as                element to render, e.g. 'button' (default 'div')
// - selected          bool  keep the liquid visible (active state)
// - className         classes for the card itself (padding, border, radius...)
// - contentClassName  classes for the content wrapper; include a display
//                     class (e.g. 'flex'), default is 'block'
// - style             inline styles for the card
// - curtain           how dark the liquid is behind the content (0..1)
// - zoom              blob size: below 1 = bigger blobs
// - ...rest           passed to the element (onClick, type, aria-*, role...)
export default function FluidCard({
  as: Tag = 'div',
  children,
  selected = false,
  className = '',
  contentClassName = 'block',
  style,
  curtain = 0.55,
  zoom = 0.55,
  ...rest
}) {
  const cardRef = useRef(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [running, setRunning] = useState(false);

  const visible = hovered || focused || selected;

  // start the animation immediately; stop it only after the reveal has shrunk
  useEffect(() => {
    if (visible) {
      setRunning(true);
      return;
    }
    const id = setTimeout(() => setRunning(false), FADE_OUT_MS);
    return () => clearTimeout(id);
  }, [visible]);

  // store where the pointer entered or left, so the reveal grows or shrinks there
  function setOrigin(e) {
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty('--reveal-x', `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--reveal-y', `${e.clientY - rect.top}px`);
  }

  return (
    <Tag
      {...rest}
      ref={cardRef}
      className={`fluid-card ${visible ? 'is-visible' : ''} ${className}`}
      style={style}
      onPointerEnter={e => {
        setOrigin(e);
        setHovered(true);
      }}
      onPointerLeave={e => {
        setOrigin(e);
        setHovered(false);
      }}
      onFocus={e => setFocused(e.currentTarget.matches(':focus-visible'))}
      onBlur={() => setFocused(false)}
    >
      <FluidBackground
        className="fluid-card__bg absolute inset-0"
        active={running}
        interactive
        curtain={curtain}
        zoom={zoom}
        resolution={1 / 5}
      />
      <span className={`relative z-10 ${contentClassName}`}>{children}</span>
    </Tag>
  );
}
