import { loginAddress } from '../router.js';
import { getUser } from '../state/session.js';
import { h } from '../ui/dom.js';

export function render() {
  const user = getUser();
  return {
    title: 'Admins only',
    element: h('div', { class: 'container page' },
      h('div', { class: 'page-header' },
        h('h1', {}, 'Admins only'),
        h('p', { class: 'lead' }, user
          ? `You are logged in as ${user.email}, which is a commuter account. Only an admin can check routes, reports and the guide.`
          : 'Only an admin can check routes, reports and the guide. If you are one, log in to continue.')),
      h('div', { class: 'button-row' },
        !user && h('a', { class: 'button button--primary button--large', href: loginAddress(location.hash) }, 'Log in'),
        h('a', { class: `button button--large ${user ? 'button--primary' : ''}`, href: '#/routes' }, 'Find a route'))),
  };
}
