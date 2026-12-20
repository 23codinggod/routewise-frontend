import { h } from './dom.js';

export function ticketSkeletons(count) {
  return Array.from({ length: count }, () =>
    h('div', { class: 'skeleton skeleton--ticket', 'aria-hidden': 'true' }));
}
