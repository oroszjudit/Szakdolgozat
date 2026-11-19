// show a minimal placeholder for screens or sections with no data yet
//
// props
// - icon         optional React node (e.g. a lucide icon)
// - title        short headline
// - description  one sentence on what to do next
// - action       optional { label, onClick } for a primary button
// - compact      bool  small inline version (no card, less spacing)
export default function EmptyState({ icon, title, description, action, compact = false }) {
  return (
    <div
      className={compact ? 'flex flex-col items-start py-2' : 'card flex flex-col items-center text-center px-6 py-12 sm:py-16'}
      style={compact ? undefined : { borderRadius: 30, borderStyle: 'dashed' }}
    >
      {icon && !compact && (
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5"
          style={{ background: 'color-mix(in srgb, var(--lime) 12%, transparent)', color: 'var(--lime)' }}
        >
          {icon}
        </div>
      )}
      <h2 className={compact ? 'text-sm font-semibold' : 'disp text-2xl'}>{title}</h2>
      <p className={`text-sm mt-1.5 ${compact ? '' : 'max-w-sm'}`} style={{ color: 'var(--muted)' }}>
        {description}
      </p>
      {action && (
        <button type="button" className={compact ? 'solid-pill px-4 py-1.5 text-xs mt-3' : 'lime px-7 py-3 text-sm mt-6'} onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  );
}
