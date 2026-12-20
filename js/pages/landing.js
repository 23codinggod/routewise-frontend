import { h } from '../ui/dom.js';

export function render() {
  return {
    title: 'Tro-tro, taxi and bus fares in Accra',
    element: h('div', { class: 'container page' },
      h('div', { class: 'page-header' },
        h('h1', { class: 'display' }, 'Know the fare', h('span', { class: 'headline-muted' }, 'before you board.')))),
  };
}
