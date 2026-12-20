import { getLatestReports } from '../api/reports.js';
import { searchRoutes } from '../api/routes.js';
import { loadDelays } from '../state/delays.js';
import { getUser } from '../state/session.js';
import { h } from '../ui/dom.js';
import { loadInto } from '../ui/loadInto.js';
import { reportList } from '../ui/reportList.js';
import { ticketSkeletons } from '../ui/skeleton.js';
import { routeTicket } from '../ui/ticket.js';

const TICKET_COUNT = 4;
const REPORT_COUNT = 4;

// One ticket per starting place, so the panel shows four different parts of the city.
function pickTickets(routes) {
  const byOrigin = new Map(routes.map((route) => [route.origin.id, route]));
  return [...byOrigin.values()].slice(0, TICKET_COUNT);
}

export function hero(signal) {
  const tickets = h('div', { class: 'preview__tickets' });
  const reports = h('div', { class: 'preview__reports-list' });

  loadInto(tickets, {
    load: () => Promise.all([searchRoutes(), loadDelays()]),
    skeleton: () => ticketSkeletons(TICKET_COUNT),
    show: ([routes, delays]) => pickTickets(routes).map((route) =>
      routeTicket(route, { delay: delays.get(route.id), signal })),
    signal,
  });
  loadInto(reports, {
    load: () => getLatestReports({ limit: REPORT_COUNT }),
    skeleton: () => [h('div', { class: 'skeleton skeleton--reports', 'aria-hidden': 'true' })],
    show: (items) => [items.length > 0
      ? reportList(items, { showJourney: true })
      : h('p', { class: 'muted' }, 'No delays have been reported yet.')],
    signal,
  });

  return h('section', { class: 'hero' },
    h('div', { class: 'container hero__text' },
      h('h1', { class: 'hero__headline' },
        'Know the fare ', h('span', { class: 'headline-muted' }, 'before you board.')),
      h('div', { class: 'hero__side' },
        h('p', { class: 'lead' },
          'Usual fares, travel times and peak-hour delays for ',
          h('span', { class: 'nowrap' }, 'tro-tro'), ', shared taxi and bus routes across Accra.'),
        h('div', { class: 'button-row' },
          h('a', { class: 'button button--primary button--large', href: '#/routes' }, 'Find a route'),
          getUser()
            ? h('a', { class: 'button button--large', href: '#/saved' }, 'My saved routes')
            : h('a', { class: 'button button--large', href: '#/register' }, 'Create an account')))),
    h('div', { class: 'hero__panel-edge' },
      h('div', { class: 'container' },
        h('div', { class: 'preview' },
          h('section', { class: 'preview__directory' },
            h('h2', { class: 'preview__title' }, 'In the directory'), tickets),
          h('section', { class: 'preview__reports' },
            h('h2', { class: 'preview__title' }, 'Latest reports'), reports)))));
}
