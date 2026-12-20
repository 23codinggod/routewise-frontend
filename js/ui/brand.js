import { h } from './dom.js';

export function brand() {
  return h('a', { class: 'brand', href: '#/' },
    h('img', { src: 'assets/favicon.svg', alt: '', width: 32, height: 32 }),
    'RouteWise');
}
