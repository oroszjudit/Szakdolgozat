// draw the flat 2D cat: only a fallback when the browser has no WebGL or the 3D model cannot load
// (see cat3d/Cat3D.jsx); the stage around it already names the cat for screen readers, so the picture itself is hidden
export default function Cat({ mood = 'rest' }) {
  const awake = mood !== 'rest';
  return (
    <svg viewBox="0 0 200 190" className="w-full h-full" aria-hidden="true">
      <ellipse cx="100" cy="176" rx="62" ry="8" fill="#000" opacity=".35" />
      <g className="breathe">
        <path className="tail" d="M146 156c36 2 42-34 20-48" stroke="#cfc9b4" strokeWidth="13" strokeLinecap="round" fill="none" />
        <ellipse cx="100" cy="140" rx="50" ry="38" fill="#cfc9b4" />
        <ellipse cx="82" cy="170" rx="14" ry="8" fill="#e4dfcc" />
        <ellipse cx="118" cy="170" rx="14" ry="8" fill="#e4dfcc" />
        <path d="M66 62L68 26l26 20zM134 62l-2-36-26 20z" fill="#cfc9b4" />
        <path d="M72 54l1-16 12 10zM128 54l-1-16-12 10z" fill="#b98c8c" />
        <ellipse cx="100" cy="82" rx="42" ry="35" fill="#cfc9b4" />
        <path d="M84 52l3 10M100 48v11M116 52l-3 10" stroke="#8f8a6e" strokeWidth="3" strokeLinecap="round" />
        {/* draw open eyes when awake, closed curves when resting */}
        {awake ? (
          <g fill="#1d1a0c">
            <ellipse cx="84" cy="84" rx="6" ry="8" />
            <ellipse cx="116" cy="84" rx="6" ry="8" />
            <circle cx="86" cy="81" r="2.2" fill="#fff" />
            <circle cx="118" cy="81" r="2.2" fill="#fff" />
          </g>
        ) : (
          <g stroke="#1d1a0c" strokeWidth="3.5" strokeLinecap="round" fill="none">
            <path d="M76 86q8 7 16 0" />
            <path d="M108 86q8 7 16 0" />
          </g>
        )}
        <path d="M96 95h8l-4 5z" fill="#b98c8c" />
        <path d="M100 100q-5 7-11 3M100 100q5 7 11 3" stroke="#1d1a0c" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <path d="M58 94l-20-4M58 100l-20 4M142 94l20-4M142 100l20 4" stroke="#a5a06a" strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="72" cy="98" rx="8" ry="5" fill="#b98c8c" opacity=".35" />
        <ellipse cx="128" cy="98" rx="8" ry="5" fill="#b98c8c" opacity=".35" />
      </g>
      {/* draw the sleeping cat's "z z" */}
      {!awake && (
        <g fill="#a9bd4f" className="disp">
          <text className="zz" x="140" y="48" fontSize="20">z</text>
          <text className="zz" style={{ animationDelay: '1s' }} x="154" y="34" fontSize="15">z</text>
        </g>
      )}
    </svg>
  );
}
