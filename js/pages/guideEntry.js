import { getGuide } from '../api/guide.js';
import { loginAddress } from '../router.js';
import { getUser } from '../state/session.js';
import { bookmarkButton } from '../ui/bookmarkButton.js';
import { h } from '../ui/dom.js';
import { categoryIcon } from '../ui/guideCard.js';
import { icon } from '../ui/icon.js';
import { loadInto } from '../ui/loadInto.js';

function missingEntry() {
  return [
    h('div', { class: 'page-header' },
      h('h1', {}, 'We could not find this entry'),
      h('p', { class: 'lead' }, 'It may have been removed. The rest of the guide is still there.')),
  ];
}

function showEntry(entry, entries, signal) {
  document.title = `${entry.title} | RouteWise`;
  const others = entries.filter(({ id, category }) => category.slug === entry.category.slug && id !== entry.id);

  return [
    h('div', { class: 'guide-entry' },
      h('article', { class: 'guide-entry__text' },
        h('p', { class: 'guide-card__category' }, categoryIcon(entry.category), entry.category.name),
        h('h1', {}, entry.title),
        entry.body.split(/\n+/).map((paragraph) => h('p', { class: 'guide-entry__body' }, paragraph)),
        getUser()
          ? bookmarkButton(entry, { className: 'button', text: 'Bookmark', signal })
          : h('a', { class: 'button', href: loginAddress(location.hash) }, icon('bookmark'), 'Log in to bookmark')),
      others.length > 0 && h('nav', { class: 'guide-entry__more', 'aria-label': `More on ${entry.category.name}` },
        h('h2', {}, 'On the same topic'),
        h('ul', {}, others.map(({ id, title }) =>
          h('li', {}, h('a', { href: `#/guide/${id}` }, title, icon('arrow-right'))))))),
  ];
}

export function render({ params, query, signal }) {
  const content = h('div', {});
  loadInto(content, {
    load: getGuide,
    skeleton: () => [h('h1', { class: 'visually-hidden' }, 'Guide entry'),
      h('div', { class: 'skeleton skeleton--guide', 'aria-hidden': 'true' })],
    show({ entries }) {
      const entry = entries.find(({ id }) => id === Number(params.id));
      return entry ? showEntry(entry, entries, signal) : missingEntry();
    },
    signal,
  });

  return {
    title: 'Guide entry',
    element: h('div', { class: 'container page page--detail' },
      // Leads back to the same search in the guide.
      h('a', { class: 'back-link', href: query.size > 0 ? `#/guide?${query}` : '#/guide' },
        icon('arrow-left'), 'Safety guide'),
      content),
  };
}
