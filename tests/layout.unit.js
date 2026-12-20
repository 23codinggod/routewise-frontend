// Checks the diagram's maths without a browser page.
import { expect, test } from '@playwright/test';
import { layOutNetwork } from '../js/diagram/layout.js';

const SIZES = [
  { width: 335, height: 620 },
  { width: 350, height: 620 },
  { width: 746, height: 560 },
  { width: 872, height: 576 },
  { width: 1240, height: 660 },
];

let routes;

test.beforeAll(async ({ playwright }) => {
  const api = await playwright.request.newContext();
  const response = await api.get('http://localhost:3000/api/routes?limit=100');
  ({ routes } = await response.json());
  await api.dispose();
});

function overlap(a, b) {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

for (const size of SIZES) {
  test(`every stop and label has its own space at ${size.width}px`, () => {
    const { stops } = layOutNetwork(routes, size);
    expect(stops).toHaveLength(18);

    stops.forEach((stop, i) => {
      for (const other of stops.slice(i + 1)) {
        const distance = Math.hypot(stop.x - other.x, stop.y - other.y);
        expect(distance, `${stop.name} and ${other.name}`).toBeGreaterThanOrEqual(44);
        expect(overlap(stop.label, other.label), `labels of ${stop.name} and ${other.name}`).toBe(false);
      }
      expect(stop.label.left).toBeGreaterThanOrEqual(0);
      expect(stop.label.right).toBeLessThanOrEqual(size.width);
    });
  });

  test(`every route is drawn at ${size.width}px`, () => {
    const { lines } = layOutNetwork(routes, size);
    expect(lines.map((line) => line.route.id)).toEqual(routes.map((route) => route.id));
    for (const { path } of lines) expect(path).not.toContain('NaN');
  });

  test(`every line starts and ends in the middle of its stops at ${size.width}px`, () => {
    const { lines, stops } = layOutNetwork(routes, size);
    const middleOf = (area) => {
      const stop = stops.find(({ id }) => id === area.id);
      return `${stop.x.toFixed(1)} ${stop.y.toFixed(1)}`;
    };
    for (const { route, path } of lines) {
      expect(path.startsWith(`M${middleOf(route.origin)}`)).toBe(true);
      expect(path.endsWith(`L${middleOf(route.destination)}`)).toBe(true);
    }
  });
}

test('stops keep their real order from west to east where there is room', () => {
  const { stops } = layOutNetwork(routes, { width: 1240, height: 660 });
  const xOf = (name) => stops.find((stop) => stop.name === name).x;
  expect(xOf('Kasoa')).toBeLessThan(xOf('Kaneshie'));
  expect(xOf('Kaneshie')).toBeLessThan(xOf('Circle'));
  expect(xOf('Circle')).toBeLessThan(xOf('Tema'));
});

test('a box that is too small still gives a drawing', () => {
  expect(layOutNetwork(routes, { width: 40, height: 620 }).stops).toHaveLength(18);
});

test('an empty directory gives an empty drawing', () => {
  expect(layOutNetwork([], SIZES[0])).toEqual({ stops: [], lines: [] });
});
