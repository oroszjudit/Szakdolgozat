// draw simple, consistent SVG icons for the sanctuary items (24 x 24 grid) in the chosen colour;
// used on the item cards, on the cat and on the landing page, instead of emojis

// draw a five-petal flower centred at (cx, cy)
function Flower({ cx, cy, r = 1.5, color }) {
  const petals = [0, 72, 144, 216, 288].map(angle => {
    const rad = (angle * Math.PI) / 180;
    return <circle key={angle} cx={cx + Math.cos(rad) * r} cy={cy + Math.sin(rad) * r} r={r * 0.85} fill={color} />;
  });
  return (
    <g>
      {petals}
      <circle cx={cx} cy={cy} r={r * 0.6} fill="#1d1a0c" opacity="0.35" />
    </g>
  );
}

const PEARLS = [
  [4, 7], [5.5, 10], [7.5, 12.6], [10, 14.3], [12, 14.8], [14, 14.3], [16.5, 12.6], [18.5, 10], [20, 7],
];

const SHAPES = {
  bow: c => (
    <>
      <path d="M12 12 L3.5 7 V17 Z M12 12 L20.5 7 V17 Z" fill={c} />
      <circle cx="12" cy="12" r="2.3" fill={c} stroke="#1d1a0c" strokeOpacity="0.3" />
    </>
  ),
  tie: c => (
    <>
      <path d="M9.5 3h5l-1.2 3.2h-2.6z" fill={c} />
      <path d="M10.7 6.6h2.6l2.4 10.4L12 21l-3.7-4z" fill={c} />
    </>
  ),
  'pearl-necklace': c => PEARLS.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.35" fill={c} />),
  'ear-piercing': c => (
    <>
      <circle cx="12" cy="7" r="1.6" fill={c} />
      <circle cx="12" cy="14" r="4" fill="none" stroke={c} strokeWidth="1.8" />
    </>
  ),
  'double-ear-piercing': c => (
    <>
      <circle cx="7.5" cy="13" r="3.4" fill="none" stroke={c} strokeWidth="1.7" />
      <circle cx="16.5" cy="13" r="3.4" fill="none" stroke={c} strokeWidth="1.7" />
      <circle cx="7.5" cy="7" r="1.3" fill={c} />
      <circle cx="16.5" cy="7" r="1.3" fill={c} />
    </>
  ),

  headband: c => <path d="M3 16 Q12 5 21 16" fill="none" stroke={c} strokeWidth="2.2" strokeLinecap="round" />,
  'flower-headband': c => (
    <>
      <path d="M3 16 Q12 5 21 16" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" />
      <Flower cx={15.5} cy={9.6} r={1.8} color={c} />
    </>
  ),
  'flower-crown': c => (
    <>
      <path d="M3 15 Q12 7 21 15" fill="none" stroke={c} strokeWidth="1.4" strokeLinecap="round" />
      <Flower cx={6.5} cy={12.4} r={1.5} color={c} />
      <Flower cx={12} cy={10.3} r={1.8} color={c} />
      <Flower cx={17.5} cy={12.4} r={1.5} color={c} />
    </>
  ),
};

// draw one item's icon
//
// props
// - id     item id from items.js
// - color  hex colour
// - size   pixel size (or use className/style to size it)
export default function ItemIcon({ id, color, size = 32, className = '', style }) {
  const draw = SHAPES[id];
  if (!draw) return null;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} style={style} aria-hidden="true">
      {draw(color)}
    </svg>
  );
}