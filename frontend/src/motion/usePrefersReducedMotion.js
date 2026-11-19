import { useEffect, useState } from 'react';
import { prefersReducedMotion } from './prefersReducedMotion';

// follow the "reduce motion" setting of the operating system, also when it changes while the page is open
export default function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(prefersReducedMotion);

  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return undefined;
    const update = () => setReduced(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  return reduced;
}
