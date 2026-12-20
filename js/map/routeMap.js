import { MAP_TILE_URL } from '../config.js';
import { h } from '../ui/dom.js';
import { formatFare, journeyName, modeLabel } from '../ui/format.js';
import { loadLeaflet } from './loadLeaflet.js';

const TILE_CREDIT = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const ACCRA = [5.62, -0.2];
const PIN_SIZE = 44;

const hasCoordinates = (area) => area.latitude !== null;
const position = (area) => [area.latitude, area.longitude];

// Places added by commuters have no coordinates yet, so their routes cannot be drawn.
function drawable(routes) {
  return routes.filter((route) => hasCoordinates(route.origin) && hasCoordinates(route.destination));
}

function groupByPlace(routes) {
  const places = new Map();
  for (const route of routes) {
    for (const area of [route.origin, route.destination]) {
      if (!places.has(area.id)) places.set(area.id, { area, routes: [] });
      places.get(area.id).routes.push(route);
    }
  }
  return [...places.values()];
}

function placePopup({ area, routes }) {
  return h('div', { class: 'place-popup' },
    h('p', { class: 'place-popup__name' }, area.name),
    h('ul', {}, routes.map((route) =>
      h('li', {}, h('a', { href: `#/routes/${route.id}` },
        h('span', {}, journeyName(route), h('small', {}, modeLabel(route.mode))),
        h('span', { class: 'tabular' }, `GH₵${formatFare(route.fareGhs)}`))))));
}

export function createRouteMap(container, signal) {
  let drawing = null;
  let routes = [];

  async function start() {
    const L = await loadLeaflet();
    if (signal.aborted) return;

    const map = L.map(container, { scrollWheelZoom: false }).setView(ACCRA, 11);
    L.tileLayer(MAP_TILE_URL, { maxZoom: 17, minZoom: 9, attribution: TILE_CREDIT }).addTo(map);
    drawing = { L, map, layer: L.layerGroup().addTo(map), lines: new Map() };
    signal.addEventListener('abort', () => map.remove());
    draw();
  }

  function draw() {
    const { L, map, layer, lines } = drawing;
    layer.clearLayers();
    lines.clear();
    if (routes.length === 0) return;

    for (const route of routes) {
      const line = L.polyline([position(route.origin), position(route.destination)],
        { className: 'map-line', interactive: false });
      lines.set(route.id, line.addTo(layer));
    }
    for (const place of groupByPlace(routes)) {
      L.marker(position(place.area), {
        title: place.area.name,
        icon: L.divIcon({ className: 'map-pin', iconSize: [PIN_SIZE, PIN_SIZE] }),
      }).bindPopup(placePopup(place), { minWidth: 220, maxHeight: 240 }).addTo(layer);
    }
    map.fitBounds(routes.flatMap((route) => [position(route.origin), position(route.destination)]),
      { padding: [36, 36], maxZoom: 14, animate: false });
  }

  const visibility = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    visibility.disconnect();
    start();
  }, { rootMargin: '200px' });
  visibility.observe(container);
  signal.addEventListener('abort', () => visibility.disconnect());

  return {
    show(nextRoutes) {
      routes = drawable(nextRoutes);
      if (drawing) draw();
    },
    highlight(routeId) {
      for (const [id, line] of drawing?.lines ?? []) {
        line.getElement()?.classList.toggle('map-line--active', id === routeId);
        if (id === routeId) line.bringToFront();
      }
    },
    refreshSize() {
      if (!drawing) return;
      drawing.map.invalidateSize();
      draw();
    },
  };
}
