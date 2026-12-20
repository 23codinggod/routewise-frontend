import { h } from './dom.js';

const PAGES = [
  ['#/admin', 'Overview'],
  ['#/admin/routes', 'Routes'],
  ['#/admin/reports', 'Reports'],
  ['#/admin/guide', 'Guide'],
];

export function adminTabs(currentHref) {
  return h('nav', { class: 'admin-tabs', 'aria-label': 'Admin' }, PAGES.map(([href, label]) =>
    h('a', { href, 'aria-current': href === currentHref && 'page' }, label)));
}
