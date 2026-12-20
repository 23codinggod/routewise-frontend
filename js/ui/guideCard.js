import { getUser } from '../state/session.js';
import { bookmarkButton } from './bookmarkButton.js';
import { h } from './dom.js';
import { icon } from './icon.js';

const CATEGORY_ICONS = {
  'boarding-safety': 'door',
  belongings: 'bag',
  'fares-and-change': 'coins',
  'first-time-riders': 'signpost',
  etiquette: 'people',
};

// Categories added to the database later get the book.
export function categoryIcon(category) {
  return icon(CATEGORY_ICONS[category.slug] ?? 'book');
}

export function guideCard(entry, { address, heading, showCategory = false, signal }) {
  return h('article', { class: 'guide-card' },
    h('div', { class: 'guide-card__text' },
      showCategory && h('p', { class: 'guide-card__category' }, categoryIcon(entry.category), entry.category.name),
      h(heading, { class: 'guide-card__title' }, h('a', { href: address }, entry.title)),
      h('p', { class: 'guide-card__start' }, entry.body)),
    getUser() && bookmarkButton(entry, { className: 'icon-button', signal }));
}
