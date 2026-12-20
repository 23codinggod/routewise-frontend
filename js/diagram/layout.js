// Turns real coordinates into a metro-style drawing. Nothing here touches the page, so it can be tested alone.

const LINE_GAP = 10;
// Routes on the same stretch run side by side: the middle first, then one to each side.
const LANES = [0, 1, -1, 2, -2, 3, -3];
const CORNER = 14;
const LABEL_HEIGHT = 20;
const LABEL_GAP = 7;

const radiusOf = (stop) => 7 + Math.min(stop.routeCount, 7);

// Central Accra is crowded and the edges are empty. Mixing each stop's real position with its
// place in the order (first, second, third...) spreads the centre without moving stops past each other.
function spread(values) {
  const sorted = [...new Set(values)].sort((a, b) => a - b);
  const first = sorted[0];
  const range = sorted.at(-1) - first || 1;
  return (value) => {
    const real = (value - first) / range;
    const order = sorted.indexOf(value) / (sorted.length - 1 || 1);
    return 0.3 * real + 0.7 * order;
  };
}

function collectPlaces(routes) {
  const places = new Map();
  for (const { origin, destination } of routes) {
    for (const area of [origin, destination]) {
      const place = places.get(area.id) ?? { ...area, routeCount: 0 };
      place.routeCount += 1;
      places.set(area.id, place);
    }
  }
  // The busiest stops choose their spot first.
  return [...places.values()].sort((a, b) => b.routeCount - a.routeCount || a.id - b.id);
}

// Every stop takes the free grid point nearest to where it belongs.
function placeStops(places, grid) {
  const acrossFor = spread(places.map((place) => place.longitude));
  const downFor = spread(places.map((place) => -place.latitude));
  const stops = [];

  for (const place of places) {
    const target = {
      column: grid.left + acrossFor(place.longitude) * (grid.right - grid.left),
      row: grid.top + downFor(-place.latitude) * (grid.bottom - grid.top),
    };
    // Used when no point is free, which happens while the page is still very narrow.
    let best = { column: Math.round(target.column), row: Math.round(target.row), distance: Infinity };
    for (let column = grid.left; column <= grid.right; column += 1) {
      for (let row = grid.top; row <= grid.bottom; row += 1) {
        const isFree = stops.every((stop) =>
          Math.abs(stop.column - column) >= grid.columnsApart || Math.abs(stop.row - row) >= grid.rowsApart);
        const distance = Math.hypot(column - target.column, row - target.row);
        if (isFree && distance < best.distance) best = { column, row, distance };
      }
    }
    stops.push({ ...place, column: best.column, row: best.row });
  }
  return stops;
}

// Walks from one grid point to another using only straight and 45 degree steps. The walk has the
// same number of steps whichever order they come in, so the choices differ only in where they bend.
function possibleWalks(from, to) {
  const across = to.column - from.column;
  const down = to.row - from.row;
  const diagonalSteps = Math.min(Math.abs(across), Math.abs(down));
  const straightSteps = Math.max(Math.abs(across), Math.abs(down)) - diagonalSteps;
  const diagonal = [Math.sign(across), Math.sign(down)];
  const straight = Math.abs(across) > Math.abs(down) ? [Math.sign(across), 0] : [0, Math.sign(down)];

  const walks = [];
  for (const share of [0, 0.25, 0.5, 0.75, 1]) {
    const before = Math.round(straightSteps * share);
    walks.push([[straight, before], [diagonal, diagonalSteps], [straight, straightSteps - before]]);
  }
  const half = Math.round(diagonalSteps / 2);
  walks.push([[diagonal, half], [straight, straightSteps], [diagonal, diagonalSteps - half]]);

  return walks.map((parts) => {
    const points = [[from.column, from.row]];
    for (const [[stepAcross, stepDown], steps] of parts) {
      for (let step = 0; step < steps; step += 1) {
        const [column, row] = points.at(-1);
        points.push([column + stepAcross, row + stepDown]);
      }
    }
    return points;
  });
}

function countBends(points) {
  let bends = 0;
  for (let i = 2; i < points.length; i += 1) {
    const [a, b, c] = [points[i - 2], points[i - 1], points[i]];
    if (b[0] - a[0] !== c[0] - b[0] || b[1] - a[1] !== c[1] - b[1]) bends += 1;
  }
  return bends;
}

function stretchesOf(points) {
  return points.slice(1).map((point, i) => [points[i].join(), point.join()].sort().join('|'));
}

// Sideways has to mean the same side whichever way a route runs.
function sidewaysOf(across, down) {
  const facing = across > 0 || (across === 0 && down > 0) ? 1 : -1;
  const length = Math.hypot(across, down);
  return [(-down / length) * facing, (across / length) * facing];
}

// The middle of every step, after moving the walk into a lane.
function stepsInLane(points, lane, cell) {
  return points.slice(1).map(([column, row], i) => {
    const [across, down] = [column - points[i][0], row - points[i][1]];
    const [sideX, sideY] = sidewaysOf(across, down);
    return {
      x: (column - across / 2) * cell + sideX * lane * LINE_GAP,
      y: (row - down / 2) * cell + sideY * lane * LINE_GAP,
      slope: Math.sign(across * down) || (across === 0 ? 'down' : 'across'),
    };
  });
}

function drawWalks(routes, stops, cell) {
  const stopById = new Map(stops.map((stop) => [stop.id, stop]));
  const usedStretches = new Set();
  const drawnSteps = [];

  const walkCost = (points, from, to) => {
    const otherStopsHit = stops.filter((stop) => stop !== from && stop !== to
      && points.some(([column, row]) => Math.hypot(column - stop.column, row - stop.row) < 1.3)).length;
    const shared = stretchesOf(points).filter((stretch) => usedStretches.has(stretch)).length;
    return otherStopsHit * 100 + countBends(points) * 3 + shared * 2;
  };

  // Lines that run the same way may not touch. Crossing at an angle is fine.
  const countTouching = (steps) => steps.filter((step) => drawnSteps.some((other) =>
    step.slope === other.slope && Math.hypot(step.x - other.x, step.y - other.y) < LINE_GAP - 1)).length;

  return routes.map((route) => {
    const from = stopById.get(route.origin.id);
    const to = stopById.get(route.destination.id);
    const walks = possibleWalks(from, to).map((points) => ({ points, cost: walkCost(points, from, to) }));
    const { points } = walks.reduce((best, walk) => (walk.cost < best.cost ? walk : best));

    const lanes = LANES.map((lane) => {
      const steps = stepsInLane(points, lane, cell);
      return { lane, steps, touching: countTouching(steps) };
    });
    const { lane, steps } = lanes.reduce((best, option) => (option.touching < best.touching ? option : best));

    drawnSteps.push(...steps);
    for (const stretch of stretchesOf(points)) usedStretches.add(stretch);
    return { route, points, lane };
  });
}

function keepCorners(points) {
  return points.filter((point, i) => {
    const [before, after] = [points[i - 1], points[i + 1]];
    if (!before || !after) return true;
    return point[0] - before[0] !== after[0] - point[0] || point[1] - before[1] !== after[1] - point[1];
  });
}

// Moves a line sideways into its lane. Each corner goes where the two moved lines meet.
function shiftSideways(corners, distance) {
  if (distance === 0) return corners;
  const edges = corners.slice(1).map(([x2, y2], i) => {
    const [x1, y1] = corners[i];
    const length = Math.hypot(x2 - x1, y2 - y1);
    const [dx, dy] = [(x2 - x1) / length, (y2 - y1) / length];
    const [moveX, moveY] = sidewaysOf(x2 - x1, y2 - y1).map((side) => side * distance);
    return { dx, dy, startX: x1 + moveX, startY: y1 + moveY, endX: x2 + moveX, endY: y2 + moveY };
  });

  // A line leaves the middle of its stop and slants into its lane, so it never misses a small stop.
  const slant = (edge) => {
    const length = Math.hypot(edge.endX - edge.startX, edge.endY - edge.startY);
    return Math.min(Math.abs(distance), length / 2);
  };
  const first = edges[0];
  const last = edges.at(-1);
  const moved = [
    corners[0],
    [first.startX + first.dx * slant(first), first.startY + first.dy * slant(first)],
  ];
  for (let i = 1; i < edges.length; i += 1) {
    const [a, b] = [edges[i - 1], edges[i]];
    const cross = a.dx * b.dy - a.dy * b.dx;
    const along = ((b.startX - a.startX) * b.dy - (b.startY - a.startY) * b.dx) / cross;
    moved.push([a.startX + a.dx * along, a.startY + a.dy * along]);
  }
  moved.push([last.endX - last.dx * slant(last), last.endY - last.dy * slant(last)], corners.at(-1));
  return moved;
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

function overlaps(a, b) {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

function labelChoices(stop, labelWidth) {
  const beside = radiusOf(stop) + LABEL_GAP;
  const above = beside + LABEL_HEIGHT / 2 - 2;
  const near = beside - 4;
  const box = (anchor, x, middle) => {
    const left = { start: x, middle: x - labelWidth / 2, end: x - labelWidth }[anchor];
    return {
      anchor, x, y: middle, left, right: left + labelWidth,
      top: middle - LABEL_HEIGHT / 2, bottom: middle + LABEL_HEIGHT / 2,
    };
  };
  return [
    box('start', stop.x + beside, stop.y),
    box('end', stop.x - beside, stop.y),
    box('middle', stop.x, stop.y - above),
    box('middle', stop.x, stop.y + above),
    box('start', stop.x + near, stop.y - beside),
    box('start', stop.x + near, stop.y + beside),
    box('end', stop.x - near, stop.y - beside),
    box('end', stop.x - near, stop.y + beside),
  ];
}

function placeLabels(stops, lines, { width, height, letterWidth }) {
  const linePoints = lines.flatMap(({ walk }) => walk);
  const stopBoxes = stops.map((stop) => {
    const radius = radiusOf(stop);
    return {
      left: stop.x - radius, right: stop.x + radius, top: stop.y - radius, bottom: stop.y + radius,
    };
  });
  const labels = new Map();

  const cost = (label, stop) => {
    const isOutside = label.left < 0 || label.right > width || label.top < 0 || label.bottom > height;
    const otherLabels = [...labels].filter(([id, other]) => id !== stop.id && overlaps(label, other)).length;
    const coveredStops = stopBoxes.filter((box) => overlaps(label, box)).length;
    const coveredLines = linePoints.filter(([x, y]) =>
      x > label.left - 4 && x < label.right + 4 && y > label.top - 2 && y < label.bottom + 2).length;
    return isOutside * 1000 + otherLabels * 500 + coveredStops * 500 + coveredLines * 10;
  };

  // The first round can only avoid labels that are already placed. The next ones correct that.
  for (let round = 0; round < 4; round += 1) {
    for (const stop of stops) {
      const choices = labelChoices(stop, stop.name.length * letterWidth + 8)
        .map((label, order) => ({ ...label, cost: cost(label, stop) + order }));
      labels.set(stop.id, choices.reduce((best, choice) => (choice.cost < best.cost ? choice : best)));
    }
  }
  return labels;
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
  const toPixels = ([column, row]) => [column * cell, row * cell];

  const gridStops = placeStops(collectPlaces(routes), grid);
  const lines = drawWalks(routes, gridStops, cell).map(({ route, points, lane }) => ({
    route,
    walk: points.map(toPixels),
    path: roundedPath(shiftSideways(keepCorners(points).map(toPixels), lane * LINE_GAP)),
  }));
  const stops = gridStops.map(({ column, row, ...stop }) => ({ ...stop, x: column * cell, y: row * cell }));
  const labels = placeLabels(stops, lines, { width, height, letterWidth: isNarrow ? 7.6 : 8.4 });

  return {
    stops: stops.map((stop) => ({ ...stop, radius: radiusOf(stop), label: labels.get(stop.id) })),
    lines: lines.map(({ route, path }) => ({ route, path })),
  };
}
