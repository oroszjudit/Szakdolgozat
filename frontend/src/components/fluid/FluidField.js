// compute the fluid background with pure maths (no React, no DOM: easy to test and explain)
//
// model: warped value noise
// 1. value noise: random numbers on a grid, smoothly blended between grid
//    points; this gives soft, organic "terrain" with no preferred direction,
//    so the blobs are irregular but never stretched
// 2. domain warp: a second noise shifts the coordinates, so edges flow
// 3. cursor (optional): pulls the liquid toward the pointer, adds a wide
//    soft glow and a small bright dot
// 4. shaping: big blobs + a little fine detail, then an edge-sharpness ramp
// 5. disc (optional, Study page): a dark disc with an almost invisible edge;
//    liquid bubbles out of it and streams outward to the edges of the page

// ---------------------------------------------------------------
// tune the look here: change these values, nothing else
// ---------------------------------------------------------------

// set the size of the main blobs: lower = bigger blobs, higher = more, smaller blobs
const BLOB_SCALE = 1.4;

// add fine detail on top of the blobs
const DETAIL_SCALE = 3.5;   // size of the detail (higher = finer)
const DETAIL_AMOUNT = 0.2;  // how much detail (0 = none)

// bend the shapes like a liquid
const WARP_STRENGTH = 0.55; // how far shapes are pushed (0 = no bending)
const WARP_SCALE = 1.3;     // size of the bending waves

// set the movement (multiplied by SPEED in FluidBackground.jsx)
const BLOB_DRIFT = 0.3;     // travel: how fast the blobs move across the screen
const WARP_DRIFT = 0.5;     // morphing: how fast the blob edges change shape

// shape the disc (Study page): the dark circle behind the timer that the liquid streams out of
const DISC_WOBBLE = 0.04;    // how uneven (liquid) the disc edge is
const DISC_SOFTNESS = 0.05;  // width of the soft, melted disc edge
const RIM_WIDTH = 0.05;      // reach of the faint edge glow
const RIM_GLOW = 0.25;       // brightness of the edge (low = almost invisible)
const BRANCH_FLOW = 1.0;     // how fast the liquid streams outward
const BRANCH_REACH = 2.5;    // how far the streams travel (large = all the way to the page edges)
const BRANCH_COUNT = 4.0;    // streams around the disc (higher = more, thinner)
const BRANCH_STRENGTH = 0.85; // brightness of the streams
const BUBBLE_SPEED = 0.6;    // how fast new streams bubble up at the edge

// send a start wave from the disc edge to the page edges when a session starts
const WAVE_SPEED = 0.8;      // how fast the wave travels outward
const WAVE_TRAVEL = 3.5;     // how far it travels before it is done (beyond the page edges)
const WAVE_WIDTH = 0.12;     // thickness of the bright wave front
const WAVE_GLOW = 0.55;      // brightness of the wave front
const WAVE_SOFTNESS = 0.3;   // how softly the streams fade in behind the front

// give the start wave this many seconds; FluidBackground keeps animating until it is done
export const WAVE_DURATION = WAVE_TRAVEL / WAVE_SPEED;

// react to the cursor (only where the background is interactive)
const CURSOR_REACH = 0.35;     // radius of the pull and the wide glow
const CURSOR_PULL = 0.6;       // how strongly the liquid is drawn toward the pointer
const CURSOR_GLOW = 0.3;       // wide, soft brightness around the pointer
const CURSOR_DOT_REACH = 0.1;  // radius of the small bright dot
const CURSOR_DOT_GLOW = 0.55;  // brightness of the small dot

// fade the blob edges in between these two values:
// closer together = sharper edges, further apart = softer, more glow
const EDGE_LOW = 0.35;
const EDGE_HIGH = 0.8;

// set where the soft glow around the cores starts and how strong it gets (0..1)
const GLOW_START = 0.5;
const GLOW_STRENGTH = 0.25;

// set where the lime cores start and reach full brightness: higher start = smaller cores
const CORE_START = 0.72;
const CORE_END = 1.0;

// cap the core brightness (1 = full neon lime, lower = softer)
const CORE_STRENGTH = 0.7;

// ---------------------------------------------------------------

// turn "#D4FF00" into [212, 255, 0]
export function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// ramp smoothly from 0 to 1 between edge0 and edge1 (same as GLSL smoothstep)
function smoothstep(edge0, edge1, x) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function mixColor(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

// give a pseudo-random number (0..1) for a grid point; the same input always gives the same output
function hash(ix, iy) {
  const s = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// compute value noise (0..1): random values at the grid corners, smoothly blended in between
function noise(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;

  // smooth the blend so there are no visible grid lines
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);

  const top = a + (b - a) * ux;
  const bottom = c + (d - c) * ux;
  return top + (bottom - top) * uy;
}

// fall off softly in a circle: 1 at the centre, fading to 0 around `reach`
function falloff(distanceSquared, reach) {
  return Math.exp(-distanceSquared / (reach * reach));
}

// draw the dark disc that the liquid streams out of, centred at (disc.x, disc.y);
// use directions instead of an angle, so there is no visible seam
// - disc.flow     0..1  how visible the streams are (0 = no session, 1 = session running)
// - disc.waveAge  seconds since the session started, or null (no start wave)
function applyDisc(value, x, y, t, disc) {
  const dx = x - disc.x;
  const dy = y - disc.y;
  const r = Math.hypot(dx, dy) || 0.0001;
  const dirX = dx / r;
  const dirY = dy / r;

  // 1. make the disc edge liquid: the radius wobbles slowly with noise
  const wobble = (noise(dirX * 1.5 + t * 0.3, dirY * 1.5 - t * 0.25) - 0.5) * 2 * DISC_WOBBLE;
  const outside = r - (disc.radius + wobble); // negative inside the disc
  const distance = Math.max(outside, 0);

  // 2. draw the streams: noise that varies around the disc and is carried outward over
  // time; the extra time term makes new streams bubble up at the edge
  const radial = outside * 1.2 - t * BRANCH_FLOW;
  const bubble = t * BUBBLE_SPEED;
  const stream = smoothstep(0.5, 0.8, noise(dirX * BRANCH_COUNT + radial + bubble, dirY * BRANCH_COUNT + radial - bubble));
  const streams = stream * Math.exp(-distance / BRANCH_REACH) * BRANCH_STRENGTH;

  // 3. light a faint edge only where a stream starts (so the frame stays almost invisible)
  const rim = Math.exp(-distance / RIM_WIDTH) * RIM_GLOW * stream;

  // 4. let streams exist only behind the travelling start wave, whose front glows
  let reached = 1;
  let frontGlow = 0;
  const travelled = disc.waveAge === null || disc.waveAge === undefined ? Infinity : disc.waveAge * WAVE_SPEED;
  if (travelled < WAVE_TRAVEL) {
    const front = disc.radius + travelled;
    reached = smoothstep(front, front - WAVE_SOFTNESS, r);
    frontGlow = Math.exp(-(((r - front) / WAVE_WIDTH) ** 2)) * WAVE_GLOW;
  }

  // 5. darken the inside, with a soft edge so it looks melted rather than cut out
  const flow = disc.flow ?? 1;
  const outsideAmount = smoothstep(-DISC_SOFTNESS, DISC_SOFTNESS, outside);
  return Math.max(value, ((streams + rim) * reached + frontGlow) * flow) * outsideAmount;
}

// compute the field intensity (0..1) at point (x, y) and time t;
// x and y are roughly in the range -1..1 (wider horizontally on wide screens)
// - cursor: optional { x, y, strength } in the same coordinates, strength 0..1
// - disc:   optional { x, y, radius } (same coordinates): a dark disc the liquid streams out of
export function fieldValue(x, y, t, cursor = null, disc = null) {
  // 1. warp the domain: two noise values push the point sideways and up/down
  const wt = t * WARP_DRIFT;
  const pushX = noise(x * WARP_SCALE + wt, y * WARP_SCALE) - 0.5;
  const pushY = noise(x * WARP_SCALE + 5.2, y * WARP_SCALE - wt) - 0.5;
  let px = x + pushX * 2 * WARP_STRENGTH;
  let py = y + pushY * 2 * WARP_STRENGTH;

  // 2. pull the liquid toward the pointer, plus a wide glow and a small dot
  let cursorLight = 0;
  if (cursor && cursor.strength > 0) {
    const dx = x - cursor.x;
    const dy = y - cursor.y;
    const d2 = dx * dx + dy * dy;

    const influence = falloff(d2, CURSOR_REACH) * cursor.strength;
    px -= dx * influence * CURSOR_PULL;
    py -= dy * influence * CURSOR_PULL;

    const dot = falloff(d2, CURSOR_DOT_REACH) * cursor.strength;
    cursorLight = influence * CURSOR_GLOW + dot * CURSOR_DOT_GLOW;
  }

  // 3. add the big blobs and a little fine detail, both drifting slowly
  const bt = t * BLOB_DRIFT;
  const blobs = noise(px * BLOB_SCALE + bt, py * BLOB_SCALE - bt * 0.7);
  const detail = noise(px * DETAIL_SCALE - bt, py * DETAIL_SCALE + bt * 0.5);
  const raw = blobs * (1 - DETAIL_AMOUNT) + detail * DETAIL_AMOUNT;

  // 4. soften the edges, and add the cursor light
  let value = smoothstep(EDGE_LOW, EDGE_HIGH, raw) + cursorLight;

  // 5. melt the liquid out of the optional dark disc
  if (disc !== null) value = applyDisc(value, x, y, t, disc);

  return Math.min(1, value);
}

// turn an intensity into a heatmap colour in three smooth steps:
// 1. body: deep purple -> plum
// 2. glow: plum gently tinted toward lime (soft halo, no hard edge)
// 3. core: lime at the hottest centres, capped by CORE_STRENGTH
// `hot` (0..1) scales the lime, which lets the rest phase dim the cores
export function heatColor(value, palette, hot) {
  // let `share` (0..1) set how much of the field the light colour covers: 0 = small
  // cores (the neon default), 1 = the light colour takes about half the area,
  // like the two equal colour blocks in the moodboard palettes
  const share = palette.share ?? 0;
  const glowStart = GLOW_START - 0.4 * share;
  const coreStart = CORE_START - 0.5 * share;
  const coreStrength = CORE_STRENGTH + 0.3 * share;

  const body = mixColor(palette.deep, palette.mid, smoothstep(0.15, 0.65, value));

  const glow = smoothstep(glowStart, CORE_END, value) * (GLOW_STRENGTH + 0.35 * share) * hot;
  const halo = mixColor(body, palette.hot, glow);

  // square it, so the core fades in slowly instead of switching on
  const coreRamp = smoothstep(coreStart, CORE_END, value);
  const core = coreRamp * coreRamp * coreStrength * hot;

  return mixColor(halo, palette.hot, core);
}