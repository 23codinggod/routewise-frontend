// Turns real coordinates into a metro-style drawing. Nothing here touches the page, so it can be tested alone.
import { placeLabels, withCarRoom } from './labels.js';
import { collectPlaces, placeStops, radiusOf } from './stops.js';
import { drawWalks } from './walks.js';

const CORNER = 14;
const ATTEMPTS = 4;

// Points a few pixels apart along a line, for checking what it runs through.
function samplesAlong(corners) {
  return corners.slice(1).flatMap(([x2, y2], i) => {
    const [x1, y1] = corners[i];
    const count = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 5);
    return Array.from({ length: count }, (_, step) => ({
      x: x1 + ((x2 - x1) * step) / count, y: y1 + ((y2 - y1) * step) / count,
    }));
  });
}

function roundedPath(points) {
  const at = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const towards = (from, to, distance) => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const share = Math.min(distance / length, 0.5);
    return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
  };
  const bends = points.slice(1, -1).map((corner, i) =>
    `L${at(towards(corner, points[i], CORNER))}Q${at(corner)} ${at(towards(corner, points[i + 2], CORNER))}`);
  return `M${at(points[0])}${bends.join('')}L${at(points.at(-1))}`;
}

// A line that touches a stop looks as if its cars stop there, so it may only touch its own two.
function countWrongStops(lines, stops) {
  return lines.reduce((sum, { route, corners }) => {
    const samples = samplesAlong(corners);
    return sum + stops.filter((stop) => stop.id !== route.origin.id && stop.id !== route.destination.id
      && samples.some(({ x, y }) => Math.hypot(x - stop.x, y - stop.y) < radiusOf(stop) + 2)).length;
  }, 0);
}

// Names and lines depend on each other: names need to know where the lines run, and lines have to go
// around names. So both are drawn again and again, and the cleanest attempt is kept.
function drawAttempts(routes, gridStops, cell, sizes) {
  const stops = gridStops.map(({ column, row, ...stop }) => ({ ...stop, x: column * cell, y: row * cell }));
  let labels = placeLabels(stops, [], sizes);
  let best = null;

  for (let attempt = 0; attempt < ATTEMPTS && best?.mess !== 0; attempt += 1) {
    const lines = drawWalks(routes, gridStops, [...labels.values()].map(withCarRoom), { ...sizes, cell });
    labels = placeLabels(stops, lines.flatMap(({ corners }) => samplesAlong(corners)), sizes);
    // Under ten, a label's cost only shows which side of the stop it is on. Over ten is a real fault.
    const labelFaults = [...labels.values()].reduce((sum, { cost }) => sum + Math.floor(cost / 10), 0);
    const mess = labelFaults + countWrongStops(lines, stops) * 5;
    if (!best || mess < best.mess) best = { mess, stops, lines, labels };
  }
  return best;
}

export function layOutNetwork(routes, { width, height }) {
  if (routes.length === 0) return { stops: [], lines: [] };

  const isNarrow = width < 640;
  const cell = isNarrow ? 16 : 20;
  const grid = {
    left: 2,
    top: 2,
    right: Math.floor(width / cell) - 2,
    bottom: Math.floor(height / cell) - 2,
    columnsApart: isNarrow ? 4 : 5,
    rowsApart: 3,
  };
  const sizes = { width, height, letterWidth: isNarrow ? 7.6 : 8.4 };
  const places = collectPlaces(routes);

  let best = null;
  for (const evenness of [0.7, 0.8, 0.6, 0.9]) {
    const drawing = drawAttempts(routes, placeStops(places, grid, evenness), cell, sizes);
    if (!best || drawing.mess < best.mess) best = drawing;
    if (best.mess === 0) break;
  }

  return {
    stops: best.stops.map((stop) => ({ ...stop, radius: radiusOf(stop), label: best.labels.get(stop.id) })),
    lines: best.lines.map(({ route, corners }) => ({ route, path: roundedPath(corners) })),
  };
}
