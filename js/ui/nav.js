import { navigate } from '../router.js';
import { endSession, getUser, isAdmin, onSessionChange } from '../state/session.js';
import { brand } from './brand.js';
import { h } from './dom.js';
import { icon } from './icon.js';
import { themeToggle } from './themeToggle.js';
import { showToast } from './toast.js';

const PUBLIC_LINKS = [
  { href: '#/routes', label: 'Find a route' },
  { href: '#/delays', label: 'Live delays' },
  { href: '#/guide', label: 'Guide' },
];
const MEMBER_LINKS = [
  { href: '#/saved', label: 'Saved routes' },
  { href: '#/contribute', label: 'Add a route' },
];
const ADMIN_LINKS = [{ href: '#/admin', label: 'Admin' }];
// The desktop bar has no room for these. The footer lists them too.
const MENU_ONLY_LINKS = [
  { href: '#/bookmarks', label: 'My bookmarks' },
  { href: '#/contributions', label: 'My contributions' },
];

function logOut() {
  endSession();
  navigate('#/');
  showToast('You are logged out.');
}

function accountButtons() {
  if (getUser()) {
    return [
      h('a', { class: 'button', href: '#/profile' }, 'Profile'),
      h('button', { class: 'button', type: 'button', onclick: logOut }, 'Log out'),
    ];
  }
  return [
    h('a', { class: 'button', href: '#/login' }, 'Log in'),
    h('a', { class: 'button button--primary', href: '#/register' }, 'Create account'),
  ];
}

export function mountNav(header) {
  const nav = h('nav', { class: 'site-nav', 'aria-label': 'Main' });
  const account = h('div', { class: 'site-header__account' });
  const menuLinks = h('nav', { class: 'menu__links', 'aria-label': 'Menu' });
  const menuAccount = h('div', { class: 'menu__account' });

  const menu = h('dialog', { class: 'menu', 'aria-label': 'Menu', tabindex: -1 },
    h('div', { class: 'menu__bar' },
      brand(),
      h('button', {
        class: 'icon-button', type: 'button', 'aria-label': 'Close menu', onclick: () => menu.close(),
      }, icon('close'))),
    menuLinks,
    menuAccount);

  const menuButton = h('button', {
    class: 'icon-button menu-button',
    type: 'button',
    'aria-label': 'Open menu',
    'aria-haspopup': 'dialog',
    onclick() {
      menu.showModal();
      // Otherwise the first link is focused and looks as if it is already chosen.
      menu.focus();
    },
  }, icon('menu'));

  function showLinks() {
    const currentPath = location.hash.split('?')[0];
    const barLinks = [...PUBLIC_LINKS, ...(getUser() ? MEMBER_LINKS : []), ...(isAdmin() ? ADMIN_LINKS : [])];
    const allLinks = [...barLinks, ...(getUser() ? MENU_ONLY_LINKS : [])];
    const link = ({ href, label }, ...extra) =>
      h('a', { href, 'aria-current': href === currentPath && 'page' }, label, ...extra);

    nav.replaceChildren(...barLinks.map((item) => link(item)));
    menuLinks.replaceChildren(...allLinks.map((item) => link(item, icon('arrow-right'))));
    account.replaceChildren(...accountButtons());
    menuAccount.replaceChildren(...accountButtons());
  }

  header.replaceChildren(
    h('div', { class: 'container site-header__bar' }, brand(), nav, themeToggle(), account, menuButton),
    menu,
  );

  // Any choice closes the menu, including a link to the page that is already open.
  menu.addEventListener('click', (event) => {
    if (event.target.closest('a, .menu__account button')) menu.close();
  });
  matchMedia('(min-width: 1120px)').addEventListener('change', () => menu.close());

  onSessionChange(showLinks);
  window.addEventListener('hashchange', () => {
    // The back gesture can change the page while the menu is open.
    menu.close();
    showLinks();
  });
  showLinks();
}
