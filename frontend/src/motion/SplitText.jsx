// split a word into letters, each in its own span with an index (--i),
// so CSS can animate the letters one after another (see .split-char);
// screen readers read the whole word once from the hidden copy
export default function SplitText({ text, className = '' }) {
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {[...text].map((char, i) => (
          <span key={i} className="split-char" style={{ '--i': i }}>
            {char === ' ' ? '\u00A0' : char}
          </span>
        ))}
      </span>
    </span>
  );
}