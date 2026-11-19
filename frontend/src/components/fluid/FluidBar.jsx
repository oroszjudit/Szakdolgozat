import FluidBackground from './FluidBackground';

// fill a bar (chart column or progress fill) with the liquid pattern instead of a flat colour;
// it shows a darker still frame, and only moves while `active` (e.g. on hover)
//
// props
// - active     bool  animate the liquid
// - highlight  bool  brighter version (e.g. the selected day)
// - className  size and shape classes
// - style      inline size, e.g. { height: 120 } or { width: '60%' }
export default function FluidBar({ active = false, highlight = false, className = '', style }) {
  return (
    <span className={`relative block overflow-hidden rounded-full ${className}`} style={style}>
      <FluidBackground
        className="absolute inset-0"
        active={active}
        interactive={active}
        curtain={highlight ? 0.15 : 0.45}
        zoom={0.6}
        resolution={1 / 4}
      />
    </span>
  );
}