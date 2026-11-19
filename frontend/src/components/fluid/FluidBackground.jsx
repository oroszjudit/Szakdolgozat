import { useEffect, useRef } from 'react';
import { useTheme } from '../../theme';
import { WAVE_DURATION, fieldValue, heatColor, hexToRgb } from './FluidField';
import useInView from './useInView';
import './fluid.css';

const SPEED = { focus: 0.45, rest: 0.18 }; // rest phase moves slower
const HOT = { focus: 1, rest: 0.35 };      // rest phase dims the lime cores
const CANVAS_ZOOM = 1.1;                   // must match `scale(1.1)` in fluid.css

// log a problem once per reason, so the console is not flooded every frame
const reported = new Set();
function reportOnce(reason, details) {
  if (reported.has(reason)) return;
  reported.add(reason);
  console.warn(`[FluidBackground] ${reason}`, details);
}

// draw the fluid heatmap background on a 2D canvas (no WebGL)
//
// every frame, compute the field for every canvas pixel (see FluidField.js)
// and write the colours into an ImageData buffer; CSS stretches the small
// canvas to full size, which smooths it; when paused (not active, or off
// screen) show a still frame, so the pattern is always visible;
// ease starting and stopping, so the motion speeds up and slows down instead of jumping
//
// built from <span>s, so it is valid inside buttons as well
//
// props
// - curtain      0..1  dark layer over the animation (0 = none)
// - rounded      bool  clip to a 32px radius (hero card)
// - active       bool  animate (false = slows down to a still frame, saves CPU)
// - interactive  bool  follow the mouse over the parent element
// - zoom         blob size multiplier: below 1 = bigger blobs, above 1 = smaller
// - discRef      optional ref to a round DOM element (e.g. the timer): a dark
//                disc is drawn exactly behind it, and the liquid streams out
//                of its edge; its position is read every frame, so it follows
//                layout changes automatically
// - flow         bool  show the streams around the disc (eases in and out)
// - waveStart    performance.now() timestamp of a session start, or null:
//                plays a wave from the disc edge out to the page edges
// - resolution   canvas pixels per screen pixel (higher = sharper, slower)
// - className    positioning classes, defaults to filling the parent
export default function FluidBackground({
  curtain = 0.35,
  rounded = false,
  active = true,
  interactive = false,
  zoom = 1,
  discRef = null,
  flow = true,
  waveStart = null,
  resolution = 1 / 8,
  className = 'absolute inset-0',
}) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const { theme, phase } = useTheme();

  // keep the latest props and theme for the loop, without restarting it
  const settings = useRef({});
  settings.current = {
        palette: {
      deep: hexToRgb(theme.vars['--fluid-deep']),
      mid: hexToRgb(theme.vars['--fluid-mid']),
      hot: hexToRgb(theme.vars['--fluid-hot']),
      share: theme.fluidShare ?? 0, // light colour's share of the liquid (themes.js)
    },
    phase,
    resolution,
    zoom,
    discRef,
    active,
    flow,
    waveStart,
  };

  // keep the animation state between pauses, so the liquid continues where it stopped
  // - motion: 0..1 eased playback speed (0 = frozen)
  // - streams: 0..1 eased visibility of the disc streams
  const clock = useRef({ time: 0, hot: 1, cursorStrength: 0, motion: active ? 1 : 0, streams: flow ? 1 : 0 });

  // keep the pointer position relative to this element, in screen pixels
  const pointer = useRef({ x: 0, y: 0, inside: false });

  // animate only while visible on screen (saves CPU on long pages)
  const inView = useInView(rootRef);

  // track the mouse over the parent (this element itself ignores pointer events)
  useEffect(() => {
    if (!interactive) return;
    const target = rootRef.current.parentElement;

    function handleMove(e) {
      const rect = rootRef.current.getBoundingClientRect();
      pointer.current = { x: e.clientX - rect.left, y: e.clientY - rect.top, inside: true };
    }
    function handleLeave() {
      pointer.current.inside = false;
    }

    target.addEventListener('pointermove', handleMove);
    target.addEventListener('pointerenter', handleMove);
    target.addEventListener('pointerleave', handleLeave);
    return () => {
      target.removeEventListener('pointermove', handleMove);
      target.removeEventListener('pointerenter', handleMove);
      target.removeEventListener('pointerleave', handleLeave);
    };
  }, [interactive]);

  // run the render loop while active, while easing to a stop, or while the start wave plays
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = clock.current;

    let frameId;
    let lastNow = performance.now();

    function draw(now) {
      const {
        palette,
        phase: currentPhase,
        resolution: res,
        zoom: blobZoom,
        discRef: discElementRef,
        active: isActive,
        flow: flowOn,
        waveStart: waveAt,
      } = settings.current;
      const dt = Math.min((now - lastNow) / 1000, 0.1); // clamp after tab switches
      lastNow = now;

      // advance the time, and ease the core brightness and the cursor strength toward their targets;
      // unknown phases fall back to "focus", so a bad value can never stop the animation
      const speed = SPEED[currentPhase] ?? SPEED.focus;
      const hotTarget = HOT[currentPhase] ?? HOT.focus;
      if (SPEED[currentPhase] === undefined) reportOnce('unknown phase, using "focus"', { phase: currentPhase });
      // ease the playback speed and the stream visibility toward their targets
      const motionTarget = isActive ? 1 : 0;
      const streamsTarget = flowOn ? 1 : 0;
      state.motion += (motionTarget - state.motion) * Math.min(dt * 3, 1);
      state.streams += (streamsTarget - state.streams) * Math.min(dt * 2, 1);

      state.time += dt * speed * state.motion;
      state.hot += (hotTarget - state.hot) * Math.min(dt * 1.5, 1);
      if (!Number.isFinite(state.time) || !Number.isFinite(state.hot)) {
        reportOnce('invalid time, reset to 0', { time: state.time, hot: state.hot, dt });
        state.time = 0;
        state.hot = 1;
      }
      const cursorTarget = interactive && pointer.current.inside ? 1 : 0;
      state.cursorStrength += (cursorTarget - state.cursorStrength) * Math.min(dt * 4, 1);

      // match the canvas size to its element (at low resolution)
      const w = Math.max(1, Math.round(canvas.clientWidth * res));
      const h = Math.max(1, Math.round(canvas.clientHeight * res));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      // turn a canvas pixel into a field coordinate; `blobZoom` below 1 shows a smaller
      // part of the field, so every blob appears bigger
      const scale = (2 / Math.min(w, h)) * blobZoom;

      // turn screen pixels (relative to this element) into field coordinates
      // (undo the CSS zoom around the centre)
      const toField = (sx, sy) => [
        ((sx - canvas.clientWidth / 2) / CANVAS_ZOOM) * res * scale,
        ((sy - canvas.clientHeight / 2) / CANVAS_ZOOM) * res * scale,
      ];

      // put the pointer into field coordinates
      const [cursorX, cursorY] = toField(pointer.current.x, pointer.current.y);
      const cursor = { x: cursorX, y: cursorY, strength: state.cursorStrength };

      // read the target element's position every frame, so the disc always sits behind it
      let disc = null;
      const discElement = discElementRef?.current;
      if (discElement) {
        const own = rootRef.current.getBoundingClientRect();
        const box = discElement.getBoundingClientRect();
        const [x, y] = toField(box.left + box.width / 2 - own.left, box.top + box.height / 2 - own.top);
        disc = {
          x,
          y,
          radius: ((box.width / 2) / CANVAS_ZOOM) * res * scale,
          flow: state.streams,
          waveAge: waveAt === null ? null : (now - waveAt) / 1000,
        };
        if (![disc.x, disc.y, disc.radius].every(Number.isFinite)) {
          reportOnce('invalid disc position, disc skipped', { disc, box, own });
          disc = null;
        }
      }
      if (![cursor.x, cursor.y, cursor.strength].every(Number.isFinite)) {
        reportOnce('invalid pointer, pointer ignored', { cursor });
        cursor.strength = 0;
        cursor.x = 0;
        cursor.y = 0;
      }

      const image = ctx.createImageData(w, h);
      for (let py = 0; py < h; py++) {
        for (let px = 0; px < w; px++) {
          const x = (px - w / 2) * scale;
          const y = (py - h / 2) * scale;
          let value = fieldValue(x, y, state.time, cursor, disc);
          if (!Number.isFinite(value)) {
            reportOnce('invalid field value', { x, y, time: state.time, cursor, disc });
            value = 0;
          }
          const [r, g, b] = heatColor(value, palette, state.hot);
          const i = (py * w + px) * 4;
          image.data[i] = r;
          image.data[i + 1] = g;
          image.data[i + 2] = b;
          image.data[i + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);

      // keep going while active, while still easing, or while the start wave plays
      const easing = Math.abs(motionTarget - state.motion) > 0.01 || Math.abs(streamsTarget - state.streams) > 0.01;
      const wavePlaying = waveAt !== null && (now - waveAt) / 1000 < WAVE_DURATION;
      if (inView && !reduceMotion && (isActive || easing || wavePlaying)) frameId = requestAnimationFrame(draw);
    }

    frameId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frameId);
    // redraw when theme.id or the phase changes: a paused canvas draws only one still frame,
    // so without this the selected buttons would keep the old colours
  }, [inView, active, flow, waveStart, interactive, theme.id, phase]);

  return (
    <span
      ref={rootRef}
      className={`fluid ${rounded ? 'fluid--rounded' : ''} ${className}`}
      style={{ '--curtain': curtain }}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="fluid__canvas" />
      <span className="fluid__curtain" />
      <span className="fluid__veil" />
    </span>
  );
}