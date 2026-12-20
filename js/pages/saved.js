import { savedRoutes } from '../state/savedRoutes.js';
import { loadDelays } from '../state/delays.js';
import { h } from '../ui/dom.js';
import { showMemberCards } from '../ui/memberCards.js';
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

  let delays;

  showMemberCards(list, {
    list: savedRoutes,
    async load() {
      const [routes, currentDelays] = await Promise.all([savedRoutes.load(), loadDelays()]);
      delays = currentDelays;
      return routes;
    },
    skeleton: () => ticketSkeletons(3),
    showCard: (route) => routeTicket(route, { heading: 'h2', delay: delays.get(route.id), signal }),
    showEmpty: nothingSaved,
    signal,
  });

  return {
    title: 'Saved routes',
    element: h('div', { class: 'container page' },
      h('div', { class: 'page-header' }, h('h1', {}, 'My saved routes')),
      list),
  };
}
