import { savedRoutes } from '../state/savedRoutes.js';
import { loadDelays } from '../state/delays.js';
import { h } from '../ui/dom.js';
import { loadInto } from '../ui/loadInto.js';
import { ticketSkeletons } from '../ui/skeleton.js';
import { statusPanel } from '../ui/statusPanel.js';
import { routeTicket } from '../ui/ticket.js';

function nothingSaved() {
  return statusPanel({
    title: 'No saved routes yet',
    text: 'Press the bookmark on any ticket to keep it here.',
    action: h('a', { class: 'button button--primary', href: '#/routes' }, 'Find a route'),
  });
}

export function render({ signal }) {
  const list = h('div', { class: 'ticket-grid' });

  // A ticket removed here stays on the page until you leave, so a wrong tap is easy to undo.
  loadInto(list, {
    load: () => Promise.all([savedRoutes.load(), loadDelays()]),
    skeleton: () => ticketSkeletons(3),
    show: ([routes, delays]) => (routes.length > 0
      ? routes.map((route) => routeTicket(route, { heading: 'h2', delay: delays.get(route.id), signal }))
      : [nothingSaved()]),
    signal,
  });

  return {
    title: 'Saved routes',
    element: h('div', { class: 'container page' },
      h('div', { class: 'page-header' }, h('h1', {}, 'My saved routes')),
      list),
  };
}
