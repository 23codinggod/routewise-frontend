import { contributeRoute } from '../api/routes.js';
import { h } from '../ui/dom.js';
import { photoSlot } from '../ui/photoSlot.js';
import { routeForm } from '../ui/routeForm.js';
import { contributionTicket } from '../ui/ticket.js';

export function render() {
  const content = h('div', { class: 'contribute__form' });

  function showForm() {
    content.replaceChildren(routeForm({
      submitLabel: 'Send for review',
      busyLabel: 'Sending',
      onSubmit: async (route) => showAdded(await contributeRoute(route)),
    }));
  }

  function showAdded(route) {
    const heading = h('h2', { tabindex: '-1' }, 'Sent for review');
    content.replaceChildren(h('div', { class: 'contribute__done' },
      heading,
      h('p', { class: 'lead' }, 'An admin checks every route before other commuters can see it.'),
      contributionTicket(route, { heading: 'h3' }),
      h('div', { class: 'button-row' },
        h('a', { class: 'button button--primary', href: '#/contributions' }, 'See my contributions'),
        h('button', { class: 'button', type: 'button', onclick: showForm }, 'Add another route'))));
    heading.focus();
    window.scrollTo(0, 0);
  }

  showForm();

  return {
    title: 'Add a route',
    element: h('div', { class: 'container page' },
      h('div', { class: 'page-header' },
        h('h1', {}, 'Add a route'),
        h('p', { class: 'lead' }, 'Tell other commuters what you pay and how long it takes.')),
      h('div', { class: 'contribute' },
        content,
        photoSlot({
          name: 'boarding', alt: 'Passengers boarding a tro-tro', className: 'contribute__photo',
        }))),
  };
}
