import { h } from './dom.js';

// Shows the drawing until assets/photos/<name>.webp exists. Adding that file needs no code change.
export function photoSlot({ name, alt, className = '' }) {
  const photo = h('img', {
    class: 'photo-slot__photo',
    src: `assets/photos/${name}.webp`,
    alt,
    loading: 'lazy',
    onload: () => photo.classList.add('is-loaded'),
    onerror: () => photo.remove(),
  });
  return h('div', { class: `photo-slot ${className}` },
    h('img', { class: 'photo-slot__drawing', src: `assets/drawings/${name}.svg`, alt: '', loading: 'lazy' }),
    photo);
}
