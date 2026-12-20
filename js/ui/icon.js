import { svg } from './dom.js';

export function icon(name) {
  return svg('svg', { class: 'icon', 'aria-hidden': 'true' },
    svg('use', { href: `assets/icons.svg#${name}` }));
}
