// Keeps the safety guide readable offline. The network always comes first: the stored copy is used
// only when a request fails, so nobody who is online gets an old page.

import { API_BASE_URL } from './js/config.js';

// The deploy workflow puts the commit id here.
const VERSION = 'local';
const FILE_CACHE = `routewise-files-${VERSION}`;
const GUIDE_CACHE = 'routewise-guide';

// Nothing personal is ever stored: no accounts, saved routes or bookmarks, and no delay reports.
const GUIDE_ADDRESSES = [`${API_BASE_URL}/guide/categories`, `${API_BASE_URL}/guide/entries`];

const FILES = [
  './',
  'assets/favicon.svg',
  'assets/fonts/inter-tight-latin.woff2',
  'assets/fonts/inter-tight-latin-ext.woff2',
  'assets/icons.svg',
  'css/admin.css',
  'css/base.css',
  'css/components.css',
  'css/landing.css',
  'css/layout.css',
  'css/map.css',
  'css/network.css',
  'css/pages.css',
  'css/ticket.css',
  'css/tokens.css',
  'js/api/admin.js',
  'js/api/auth.js',
  'js/api/client.js',
  'js/api/guide.js',
  'js/api/me.js',
  'js/api/reports.js',
  'js/api/routes.js',
  'js/config.js',
  'js/diagram/animate.js',
  'js/diagram/draw.js',
  'js/diagram/labels.js',
  'js/diagram/layout.js',
  'js/diagram/networkDiagram.js',
  'js/diagram/stops.js',
  'js/diagram/usedSpace.js',
  'js/diagram/walks.js',
  'js/landing/fareFinder.js',
  'js/landing/features.js',
  'js/landing/hero.js',
  'js/landing/journeySearch.js',
  'js/landing/network.js',
  'js/landing/steps.js',
  'js/main.js',
  'js/map/loadLeaflet.js',
  'js/map/routeMap.js',
  'js/pages/accountLayout.js',
  'js/pages/admin/guide.js',
  'js/pages/admin/overview.js',
  'js/pages/admin/reports.js',
  'js/pages/admin/routes.js',
  'js/pages/adminsOnly.js',
  'js/pages/bookmarks.js',
  'js/pages/contribute.js',
  'js/pages/contributions.js',
  'js/pages/delays.js',
  'js/pages/directory.js',
  'js/pages/guide.js',
  'js/pages/guideEntry.js',
  'js/pages/landing.js',
  'js/pages/login.js',
  'js/pages/notFound.js',
  'js/pages/profile.js',
  'js/pages/register.js',
  'js/pages/routeDetail.js',
  'js/pages/saved.js',
  'js/router.js',
  'js/state/bookmarks.js',
  'js/state/delays.js',
  'js/state/memberList.js',
  'js/state/savedRoutes.js',
  'js/state/session.js',
  'js/theme-init.js',
  'js/ui/adminTabs.js',
  'js/ui/bookmarkButton.js',
  'js/ui/brand.js',
  'js/ui/confirmDialog.js',
  'js/ui/dom.js',
  'js/ui/footer.js',
  'js/ui/form.js',
  'js/ui/formField.js',
  'js/ui/format.js',
  'js/ui/guideCard.js',
  'js/ui/hourChart.js',
  'js/ui/icon.js',
  'js/ui/loadInto.js',
  'js/ui/memberCards.js',
  'js/ui/memberToggle.js',
  'js/ui/nav.js',
  'js/ui/photoSlot.js',
  'js/ui/reportBadge.js',
  'js/ui/reportForm.js',
  'js/ui/reportList.js',
  'js/ui/reviewList.js',
  'js/ui/routeForm.js',
  'js/ui/routeReports.js',
  'js/ui/saveButton.js',
  'js/ui/skeleton.js',
  'js/ui/statusPanel.js',
  'js/ui/themeToggle.js',
  'js/ui/ticket.js',
  'js/ui/toast.js',
  'js/ui/wakingNotice.js',
  'js/validation/rules.js',
];

async function storeEverything() {
  const files = await caches.open(FILE_CACHE);
  // "reload" skips the browser's own cache, which could still hold files from before the deploy.
  await files.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })));
  try {
    const guide = await caches.open(GUIDE_CACHE);
    await guide.addAll(GUIDE_ADDRESSES);
  } catch {
    // The API may be asleep. The guide is then stored when someone opens it.
  }
  await self.skipWaiting();
}

async function deleteOldFiles() {
  const names = await caches.keys();
  await Promise.all(names
    .filter((name) => name.startsWith('routewise-files-') && name !== FILE_CACHE)
    .map((name) => caches.delete(name)));
  await self.clients.claim();
}

async function fromNetworkOrStore(request) {
  try {
    const response = await fetch(request);
    if (response.ok && GUIDE_ADDRESSES.includes(request.url)) {
      const guide = await caches.open(GUIDE_CACHE);
      await guide.put(request.url, response.clone());
    }
    return response;
  } catch {
    return (await caches.match(request.url, { ignoreVary: true })) ?? Response.error();
  }
}

self.addEventListener('install', (event) => event.waitUntil(storeEverything()));
self.addEventListener('activate', (event) => event.waitUntil(deleteOldFiles()));
self.addEventListener('fetch', (event) => {
  const { method, url } = event.request;
  const isOurFile = new URL(url).origin === location.origin;
  if (method === 'GET' && (isOurFile || GUIDE_ADDRESSES.includes(url))) {
    event.respondWith(fromNetworkOrStore(event.request));
  }
});
