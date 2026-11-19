import useReveal from './useReveal';

// animate the content in when it first scrolls into view
//
// variants (see motion.css):
// - up       fades in while rising a little (default; cards, paragraphs)
// - fade     opacity only
// - scale    fades in from 96% size (large panels)
// - mask     slides up from behind an invisible edge (headings)
// - stagger  the direct children come in one after another; give each
//            child style={{ '--i': index }} to set its order
//
// props: as (element type), variant, delay (ms), className, style
export default function Reveal({ as: Tag = 'div', variant = 'up', delay = 0, className = '', style, children, ...rest }) {
  const [ref, visible] = useReveal();
  const base = variant === 'stagger' ? 'stagger' : `reveal reveal--${variant}`;

  return (
    <Tag
      ref={ref}
      className={`${base} ${visible ? 'is-visible' : ''} ${className}`}
      style={{ '--delay': `${delay}ms`, ...style }}
      {...rest}
    >
      {/* put the mask's clip on an inner span, because a fully clipped element would never be reported as visible by IntersectionObserver */}
      {variant === 'mask' ? <span className="reveal__mask-inner">{children}</span> : children}
    </Tag>
  );
}