import { h } from '../ui/dom.js';

const FOLDER = new URL('../../assets/vendor/leaflet/', import.meta.url);
let leaflet = null;

function loadStyles() {
  return new Promise((resolve, reject) => {
    // First in the page, so the site's own map styles win over Leaflet's.
    document.head.prepend(h('link', {
      rel: 'stylesheet', href: new URL('leaflet.css', FOLDER), onload: resolve, onerror: reject,
    }));
  });
}

// Loaded only when a map is about to be seen, because it is larger than the rest of the site's code.
export function loadLeaflet() {
  leaflet ??= Promise.all([import(new URL('leaflet.js', FOLDER)), loadStyles()]).then(() => window.L);
  return leaflet;
}
