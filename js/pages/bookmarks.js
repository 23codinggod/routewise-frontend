import { bookmarks } from '../state/bookmarks.js';
import { h } from '../ui/dom.js';
import { guideCard } from '../ui/guideCard.js';
import { showMemberCards } from '../ui/memberCards.js';
import { statusPanel } from '../ui/statusPanel.js';

function nothingBookmarked() {
  return statusPanel({
    title: 'No bookmarks yet',
    text: 'Press the bookmark beside any guide entry to keep it here.',
    action: h('a', { class: 'button button--primary', href: '#/guide' }, 'Read the guide'),
  });
}

export function render({ signal }) {
  const list = h('div', { class: 'guide-topic__entries' });

  showMemberCards(list, {
    list: bookmarks,
    load: bookmarks.load,
    skeleton: () => [h('div', { class: 'skeleton skeleton--report', 'aria-hidden': 'true' })],
    showCard: (entry) =>
      guideCard(entry, { address: `#/guide/${entry.id}`, heading: 'h2', showCategory: true, signal }),
    showEmpty: nothingBookmarked,
    signal,
  });

  return {
    title: 'My bookmarks',
    element: h('div', { class: 'container page' },
      h('div', { class: 'page-header' },
        h('h1', {}, 'My bookmarks'),
        h('p', { class: 'lead' }, 'Entries you kept from the safety guide.')),
      list),
  };
}
