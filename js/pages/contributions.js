import { getContributions } from '../api/me.js';
import { h } from '../ui/dom.js';
import { loadInto } from '../ui/loadInto.js';
import { ticketSkeletons } from '../ui/skeleton.js';
import { statusPanel } from '../ui/statusPanel.js';
import { contributionTicket } from '../ui/ticket.js';

function nothingAdded() {
  return statusPanel({
    title: 'You have not added a route yet',
    text: 'If a route you take is missing, add it with the fare you usually pay.',
    action: h('a', { class: 'button button--primary', href: '#/contribute' }, 'Add a route'),
  });
}

export function render({ signal }) {
  const list = h('div', { class: 'ticket-grid' });

  loadInto(list, {
    load: getContributions,
    skeleton: () => ticketSkeletons(3),
    show: (routes) => (routes.length > 0
      ? routes.map((route) => contributionTicket(route))
      : [nothingAdded()]),
    signal,
  });

  return {
    title: 'My contributions',
    element: h('div', { class: 'container page' },
      h('div', { class: 'page-header' },
        h('h1', {}, 'My contributions'),
        h('p', { class: 'lead' }, 'Routes appear in the directory once an admin approves them.')),
      list),
  };
}
