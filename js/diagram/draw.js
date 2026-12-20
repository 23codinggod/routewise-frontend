import { svg } from '../ui/dom.js';
import { journeyName } from '../ui/format.js';

const TOUCH_RADIUS = 22;
const TEXT_DROP = 5;

function drawLine({ route, path }, isDelayed) {
  const line = svg('g', { class: `network-line network-line--${route.mode} ${isDelayed ? 'is-delayed' : ''}` },
    // pathLength makes every line count as 1 long, so one animation draws them all.
    svg('path', { class: 'network-line__stroke', d: path, pathLength: route.mode === 'shared_taxi' ? null : 1 }),
    route.mode === 'bus' && svg('path', { class: 'network-line__core', d: path, pathLength: 1 }));
  line.dataset.route = journeyName(route);
  return line;
}

function drawStop(stop) {
  const routeWord = stop.routeCount === 1 ? 'route' : 'routes';
  const { label } = stop;
  return svg('g', {
    class: 'network-stop',
    role: 'button',
    tabindex: 0,
    'aria-pressed': 'false',
    'aria-label': `${stop.name}, ${stop.routeCount} ${routeWord}`,
  },
  svg('circle', { class: 'network-stop__target', cx: stop.x, cy: stop.y, r: TOUCH_RADIUS }),
  svg('circle', { class: 'network-stop__ring', cx: stop.x, cy: stop.y, r: stop.radius }),
  // Narrow screens leave some lines no way around a name. The line then stops at each side of it.
  label.isCrossed && svg('rect', {
    class: 'network-stop__plate',
    x: label.left,
    y: label.top,
    width: label.right - label.left,
    height: label.bottom - label.top,
  }),
  svg('text', { class: 'network-stop__name', x: label.x, y: label.y + TEXT_DROP, 'text-anchor': label.anchor },
    stop.name));
}

export function drawNetwork(layout, { width, height, delayedRouteIds }) {
  const lines = layout.lines.map((line) => {
    const element = drawLine(line, delayedRouteIds.has(line.route.id));
    return { route: line.route, element, stroke: element.firstElementChild };
  });
  const stops = layout.stops.map((stop) => ({ stop, element: drawStop(stop) }));
  const vehicles = svg('g', { class: 'network-vehicles', 'aria-hidden': 'true' });

  const drawing = svg('svg', {
    class: 'network-drawing', viewBox: `0 0 ${width} ${height}`, role: 'group', 'aria-label': 'Route diagram',
  },
  svg('g', { 'aria-hidden': 'true' }, lines.map(({ element }) => element)),
  vehicles,
  svg('g', {}, stops.map(({ element }) => element)));

  return { drawing, lines, stops, vehicles };
}
