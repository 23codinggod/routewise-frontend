import { ApiError } from '../api/client.js';
import { getLatestReports } from '../api/reports.js';
import { getRoute } from '../api/routes.js';
import { createRouteMap } from '../map/routeMap.js';
import { loginAddress } from '../router.js';
import { getUser } from '../state/session.js';
import { h } from '../ui/dom.js';
import { journeyName } from '../ui/format.js';
import { icon } from '../ui/icon.js';
import { loadInto } from '../ui/loadInto.js';
import { reportList } from '../ui/reportList.js';
import { largeTicket } from '../ui/ticket.js';

async function getRouteOrNothing(routeId) {
  try {
    return await getRoute(routeId);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

function missingRoute() {
  return [
    h('div', { class: 'page-header' }, h('h1', {}, 'We could not find this route')),
    h('p', { class: 'lead' }, 'It may have been removed, or it is still waiting for review.'),
  ];
}

function routeReports(routeId, signal) {
  const reports = h('div', {});
  loadInto(reports, {
    load: () => getLatestReports({ routeId, limit: 5 }),
    skeleton: () => [h('div', { class: 'skeleton skeleton--report', 'aria-hidden': 'true' })],
    show: (items) => [items.length > 0
      ? reportList(items)
      : h('p', { class: 'muted' }, 'Nobody has reported a delay on this route yet.')],
    signal,
  });
  return reports;
}

function showRoute(route, signal) {
  document.title = `${journeyName(route)} | RouteWise`;

  const mapPanel = h('div', { class: 'map-panel map-panel--detail' });
  if (route.origin.latitude !== null && route.destination.latitude !== null) {
    createRouteMap(mapPanel, signal).show([route]);
  } else {
    mapPanel.classList.add('map-panel--empty');
    mapPanel.append(h('p', {}, 'One of these places is not on our map yet.'));
  }

  return [
    h('div', { class: 'route-detail' },
      h('div', { class: 'route-detail__main' },
        largeTicket(route, signal),
        !getUser() && h('a', { class: 'button', href: loginAddress(location.hash) },
          icon('bookmark'), 'Log in to save this route'),
        h('section', {},
          h('h2', {}, 'At peak hours'),
          h('p', { class: 'route-detail__note' }, route.peakNote)),
        h('section', {},
          h('h2', {}, 'Latest reports'),
          routeReports(route.id, signal))),
      h('div', { class: 'route-detail__side' },
        mapPanel,
        h('p', { class: 'muted small' }, 'The line joins the two places. It is not the exact road.'))),
  ];
}

export function render({ params, signal }) {
  const content = h('div', {});
  loadInto(content, {
    load: () => getRouteOrNothing(params.id),
    skeleton: () => [h('h1', { class: 'visually-hidden' }, 'Route'),
      h('div', { class: 'skeleton skeleton--large-ticket', 'aria-hidden': 'true' })],
    show: (route) => (route ? showRoute(route, signal) : missingRoute()),
    signal,
  });

  return {
    title: 'Route',
    element: h('div', { class: 'container page page--detail' },
      h('a', { class: 'back-link', href: '#/routes' }, icon('arrow-left'), 'All routes'),
      content),
  };
}
