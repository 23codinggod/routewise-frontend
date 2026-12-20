import { getUser, hasSessionRunOut } from './state/session.js';

const ROUTES = [
  { path: /^\/$/, load: () => import('./pages/landing.js') },
  { path: /^\/login$/, load: () => import('./pages/login.js'), isForGuests: true },
  { path: /^\/register$/, load: () => import('./pages/register.js'), isForGuests: true },
  { path: /^\/routes$/, load: () => import('./pages/directory.js') },
  { path: /^\/routes\/(?<id>\d+)$/, load: () => import('./pages/routeDetail.js') },
  { path: /^\/profile$/, load: () => import('./pages/profile.js'), needsLogin: true },
  { path: /^\/saved$/, load: () => import('./pages/saved.js'), needsLogin: true },
  { path: /^\/contribute$/, load: () => import('./pages/contribute.js'), needsLogin: true },
  { path: /^\/contributions$/, load: () => import('./pages/contributions.js'), needsLogin: true },
];
const NOT_FOUND = { load: () => import('./pages/notFound.js') };

const main = document.getElementById('main');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let currentVisit = null;

export function navigate(address, { replace = false } = {}) {
  if (address === location.hash) showCurrentPage();
  else if (replace) location.replace(address);
  else location.hash = address;
}

export function loginAddress(returnTo, reason) {
  const query = new URLSearchParams({ next: returnTo });
  if (reason) query.set('reason', reason);
  return `#/login?${query}`;
}

function parseAddress() {
  const [path, query] = (location.hash.slice(1) || '/').split('?');
  for (const route of ROUTES) {
    const match = path.match(route.path);
    if (match) return { route, params: match.groups ?? {}, query: new URLSearchParams(query) };
  }
  return { route: NOT_FOUND, params: {}, query: new URLSearchParams() };
}

async function swapContent(element) {
  if (!document.startViewTransition || reducedMotion.matches) {
    main.replaceChildren(element);
    return;
  }
  const transition = document.startViewTransition(() => main.replaceChildren(element));
  // The browser skips the animation when another page opens during it. The swap still happens.
  transition.ready.catch(() => {});
  transition.finished.catch(() => {});
  await transition.updateCallbackDone;
}

async function showCurrentPage() {
  const { route, params, query } = parseAddress();
  if (route.needsLogin && !getUser()) {
    navigate(loginAddress(location.hash, hasSessionRunOut() && 'expired'), { replace: true });
    return;
  }
  if (route.isForGuests && getUser()) {
    navigate('#/routes', { replace: true });
    return;
  }

  const isFirstPage = currentVisit === null;
  currentVisit?.abort();
  // Pages stop their timers, maps and listeners when this signal fires.
  currentVisit = new AbortController();
  const { signal } = currentVisit;

  const page = await route.load();
  if (signal.aborted) return;

  const { title, element } = page.render({ params, query, signal });
  document.title = `${title} | RouteWise`;
  await swapContent(element);
  if (signal.aborted) return;
  window.scrollTo(0, 0);

  // Tells screen readers about the new page. The browser itself announces the first one.
  if (!isFirstPage) {
    const heading = main.querySelector('h1');
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }
}

export function startRouter() {
  window.addEventListener('hashchange', showCurrentPage);
  showCurrentPage();
}
