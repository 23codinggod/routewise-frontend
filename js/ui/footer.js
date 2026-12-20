import { getUser, isAdmin, onSessionChange } from '../state/session.js';
import { brand } from './brand.js';
import { h } from './dom.js';

function linkGroup(title, links) {
  return h('nav', { 'aria-label': title },
    h('h2', {}, title),
    h('ul', {}, links.map(([href, label]) => h('li', {}, h('a', { href }, label)))));
}

export function mountFooter(footer) {
  const links = h('div', { class: 'site-footer__links' });

  function showLinks() {
    links.replaceChildren(
      linkGroup('Routes', [
        ['#/routes', 'Find a route'],
        ['#/delays', 'Live delays'],
        ['#/guide', 'Safety guide'],
        ['#/contribute', 'Add a route'],
        ['#/saved', 'Saved routes'],
      ]),
      linkGroup('Account', getUser()
        ? [
          ['#/profile', 'Profile'],
          ['#/bookmarks', 'My bookmarks'],
          ['#/contributions', 'My contributions'],
          ...(isAdmin() ? [['#/admin', 'Admin']] : []),
        ]
        : [['#/login', 'Log in'], ['#/register', 'Create account']]),
    );
  }

  footer.append(h('div', { class: 'container' },
    h('div', { class: 'site-footer__grid' },
      h('div', { class: 'site-footer__about' },
        brand(),
        h('p', {}, 'Fares are typical amounts, not official prices. Confirm with the mate or driver before you board.')),
      links),
    h('p', { class: 'site-footer__legal' },
      'Made for CS3139 Web Technologies at Academic City University.')));

  onSessionChange(showLinks);
  showLinks();
}
