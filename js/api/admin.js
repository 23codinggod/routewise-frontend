import { navigate } from '../router.js';
import { bookmarks } from '../state/bookmarks.js';
import { forgetDelays } from '../state/delays.js';
import { savedRoutes } from '../state/savedRoutes.js';
import { getUser, updateUser } from '../state/session.js';
import { request } from './client.js';
import { forgetGuide } from './guide.js';
import { fetchEveryPage, forgetRoutes } from './routes.js';

// A 403 means this account is no longer an admin. Opening the address again then shows why.
async function asAdmin(send) {
  try {
    return await send();
  } catch (error) {
    if (error.status === 403) {
      updateUser({ ...getUser(), role: 'commuter' });
      navigate(location.hash);
    }
    throw error;
  }
}

// The site keeps answers for a while, and an admin expects to see a change at once.
function forgetEverythingAboutRoutes() {
  forgetRoutes();
  forgetDelays();
  savedRoutes.forget();
}

function forgetEverythingAboutGuide() {
  forgetGuide();
  bookmarks.forget();
}

export function getStats() {
  return asAdmin(() => request('GET', '/admin/stats'));
}

export function getRoutesForReview(status) {
  return asAdmin(() => fetchEveryPage('/admin/routes', { status }));
}

export async function updateRoute(routeId, changes) {
  const { route } = await asAdmin(() => request('PATCH', `/admin/routes/${routeId}`, changes));
  forgetEverythingAboutRoutes();
  return route;
}

export async function removeRoute(routeId) {
  await asAdmin(() => request('DELETE', `/admin/routes/${routeId}`));
  forgetEverythingAboutRoutes();
}

export async function getReportsForReview({ flagged, limit }) {
  const query = new URLSearchParams({ flagged, limit });
  return (await asAdmin(() => request('GET', `/admin/reports?${query}`))).reports;
}

export async function flagReport(reportId, reason) {
  const { report } = await asAdmin(() => request('PUT', `/admin/reports/${reportId}/flag`, { reason }));
  forgetDelays();
  return report;
}

export async function unflagReport(reportId) {
  await asAdmin(() => request('DELETE', `/admin/reports/${reportId}/flag`));
  forgetDelays();
}

export async function createGuideEntry(entry) {
  const created = await asAdmin(() => request('POST', '/admin/guide/entries', entry));
  forgetEverythingAboutGuide();
  return created.entry;
}

export async function updateGuideEntry(entryId, changes) {
  const { entry } = await asAdmin(() => request('PATCH', `/admin/guide/entries/${entryId}`, changes));
  forgetEverythingAboutGuide();
  return entry;
}

export async function deleteGuideEntry(entryId) {
  await asAdmin(() => request('DELETE', `/admin/guide/entries/${entryId}`));
  forgetEverythingAboutGuide();
}
