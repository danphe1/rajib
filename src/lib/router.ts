import { useEffect, useState } from 'react';
import { PAGES, pagePath, type PageView } from '../../shared/types';

/** Old links such as #timeline?category=political keep working: they move to /timeline?category=political. */
export function upgradeHash() {
  const [name, query] = window.location.hash.slice(1).split('?');
  if (!PAGES.includes(name as PageView)) return;
  const search = new URLSearchParams(query);
  if (new URLSearchParams(window.location.search).get('preview') === '1') search.set('preview', '1');
  window.history.replaceState(null, '', pagePath(name as PageView) + (search.size ? `?${search}` : ''));
}

export const currentPage = (): PageView | null => {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return PAGES.find((p) => pagePath(p) === path) ?? null;
};

let locked = false;
export const setLocked = (value: boolean) => { locked = value; };
/** Pages behind the trial password are asked from the server, which shows the password form. */
export const askPassword = () => window.location.assign('/api/site-access');

const EVENT = 'site:navigate';
export const href = (page: PageView, params: Record<string, string> = {}, anchor = '') => {
  const search = new URLSearchParams(params);
  if (new URLSearchParams(window.location.search).get('preview') === '1') search.set('preview', '1');
  return pagePath(page) + (search.size ? `?${search}` : '') + (anchor ? `#${anchor}` : '');
};

export function navigate(url: string, options: { replace?: boolean; keepScroll?: boolean } = {}) {
  if (locked && new URL(url, window.location.href).pathname !== '/') return window.location.assign(url);
  window.history[options.replace ? 'replaceState' : 'pushState'](null, '', url);
  window.dispatchEvent(new CustomEvent(EVENT));
  if (options.keepScroll) return;
  const id = url.split('#')[1];
  requestAnimationFrame(() => {
    const target = id && document.getElementById(id);
    if (target) target.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });
  });
}

/** Re-renders on every address change, including back and forward. */
export function useLocation() {
  const read = () => window.location.pathname + window.location.search;
  const [location, setLocation] = useState(read);
  useEffect(() => {
    const sync = () => { upgradeHash(); setLocation(read()); };
    for (const name of ['popstate', 'hashchange', EVENT]) window.addEventListener(name, sync);
    return () => { for (const name of ['popstate', 'hashchange', EVENT]) window.removeEventListener(name, sync); };
  }, []);
  return location;
}
