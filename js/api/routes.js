import { request } from './client.js';

const PAGE_SIZE = 100;
const KEEP_FOR_MS = 5 * 60_000;

const recentSearches = new Map();
let areas = null;

export async function fetchEveryPage(path, filters) {
  const routes = [];
  let total;
  let page = 1;
  do {
    const query = new URLSearchParams({ ...filters, page, limit: PAGE_SIZE });
    const result = await request('GET', `${path}?${query}`);
    routes.push(...result.routes);
    total = result.total;
    page += 1;
  } while (routes.length < total && page * PAGE_SIZE <= 10_000);
  return routes;
}

// Every match is loaded, because the API cannot sort and the page sorts the whole list itself.
// Answers are reused for a few minutes: the API allows a campus network only so many requests.
export function searchRoutes(filters = {}) {
  const key = new URLSearchParams(filters).toString();
  const recent = recentSearches.get(key);
  if (recent && Date.now() - recent.time < KEEP_FOR_MS) return recent.routes;

  const routes = fetchEveryPage('/routes', filters);
  recentSearches.set(key, { routes, time: Date.now() });
  routes.catch(() => recentSearches.delete(key));
  return routes;
}

export async function getRoute(routeId) {
  return (await request('GET', `/routes/${routeId}`)).route;
}

export async function contributeRoute(route) {
  return (await request('POST', '/routes', route)).route;
}

export function getAreas() {
  areas ??= request('GET', '/areas').then((result) => result.areas);
  areas.catch(() => { areas = null; });
  return areas;
}

export function forgetRoutes() {
  recentSearches.clear();
  areas = null;
}
