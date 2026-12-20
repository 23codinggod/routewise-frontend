import { h } from '../ui/dom.js';

export function render() {
  return {
    title: 'Page not found',
    element: h('div', { class: 'container page' },
      h('div', { class: 'page-header' },
        h('p', { class: 'eyebrow' }, 'Error 404'),
        h('h1', {}, 'No car goes here.',
          h('span', { class: 'headline-muted' }, 'This page does not exist.')),
        h('p', { class: 'lead' }, 'The link may be old, or the address may have a typing mistake.')),
      h('div', { class: 'button-row' },
        h('a', { class: 'button button--primary button--large', href: '#/routes' }, 'Find a route'),
        h('a', { class: 'button button--large', href: '#/' }, 'Go to the home page'))),
  };
}
