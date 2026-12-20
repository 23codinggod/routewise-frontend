import { h } from '../ui/dom.js';
import { photoSlot } from '../ui/photoSlot.js';

// Only addresses inside this site are accepted, so a link cannot send people elsewhere after login.
export function returnAddress(query) {
  const next = query.get('next');
  return next?.startsWith('#/') ? next : '#/routes';
}

export function accountLayout({ heading, intro, form, footer }) {
  return h('div', { class: 'container account' },
    h('div', { class: 'account__form' },
      h('div', { class: 'account__intro' }, h('h1', {}, heading), intro),
      form,
      h('p', {}, footer)),
    photoSlot({ name: 'street', alt: 'A busy street in Accra', className: 'account__photo' }));
}
