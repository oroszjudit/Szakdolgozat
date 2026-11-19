import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from './prefersReducedMotion';

// write a scroll-linked progress for one element into the CSS variable `--scroll`,
// from 0 (element at the top of the page) to 1 (scrolled out of view);
// CSS then maps the value to transforms (see motion.css, .hero-scroll)
//
// performance: one passive scroll listener, at most one update per animation
// frame, and the value goes straight to the DOM (no React re-render)
export default function useScrollProgress() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -rect.top / Math.max(1, rect.height)));
      el.style.setProperty('--scroll', progress.toFixed(3));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return ref;
}