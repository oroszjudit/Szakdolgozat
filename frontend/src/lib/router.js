import { useCallback, useEffect, useState } from 'react';

// route the pages with the browser History API (no extra dependency):
// every page has its own URL, and the back / forward buttons work
//
// the host must serve index.html for every path (Vite dev does this by default;
// on Netlify/Vercel add a SPA fallback rewrite)
export const ROUTES = {
  landing: '/',
  about: '/about', // the landing page, reachable while signed in
  focus: '/study',
  stats: '/analytics',
  sanctuary: '/sanctuary',
  settings: '/settings',
  onboarding: '/welcome',
  admin: '/admin',
};

// ignore trailing slashes ("/study/" = "/study"); unknown paths give the 404 page
const normalize = path => (path.length > 1 ? path.replace(/\/+$/, '') : path);
const pageFromPath = path => Object.keys(ROUTES).find(key => ROUTES[key] === normalize(path)) || 'notFound';

// return [page, go(page, { replace })]
export function useRoute() {
  const [page, setPage] = useState(() => pageFromPath(window.location.pathname));

  // tidy the URL of a known page (e.g. a trailing slash); unknown URLs stay as typed, under the 404 page
  useEffect(() => {
    if (ROUTES[page] && ROUTES[page] !== window.location.pathname) window.history.replaceState(null, '', ROUTES[page]);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onPop = () => setPage(pageFromPath(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const go = useCallback((next, { replace = false } = {}) => {
    const url = ROUTES[next] || '/';
    if (url !== window.location.pathname) window.history[replace ? 'replaceState' : 'pushState'](null, '', url);
    setPage(next);
    window.scrollTo(0, 0);
  }, []);

  return [page, go];
}