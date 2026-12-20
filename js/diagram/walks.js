import { radiusOf } from './stops.js';
import { createUsedSpace } from './usedSpace.js';

const LINE_GAP = 10;
// Routes on the same stretch run side by side: the middle first, then one to each side.
const LANES = [0, 1, -1, 2, -2, 3, -3];
const MOST_BEND_PLACES = 8;
// A shorter piece between a stop and a bend would look like a kink.
const SHORTEST_PIECE = 3;

// Walks from one grid point to another using only straight and 45 degree steps. The walk has the
// same number of steps whichever order they come in, so the choices differ only in where they bend.
function bendPlaces(steps) {
  const [first, last] = [SHORTEST_PIECE, steps - SHORTEST_PIECE];
  const every = Math.max(1, Math.ceil((last - first) / MOST_BEND_PLACES));
  const places = [];
  for (let place = first; place <= last; place += every) places.push(place);
  return places;
}

function possibleWalks(from, to) {
  const across = to.column - from.column;
  const down = to.row - from.row;
  const diagonalSteps = Math.min(Math.abs(across), Math.abs(down));
  const straightSteps = Math.max(Math.abs(across), Math.abs(down)) - diagonalSteps;
  const diagonal = [Math.sign(across), Math.sign(down)];
  const straight = Math.abs(across) > Math.abs(down) ? [Math.sign(across), 0] : [0, Math.sign(down)];

  const walks = [];
  for (const before of [0, ...bendPlaces(straightSteps), straightSteps]) {
    walks.push([[straight, before], [diagonal, diagonalSteps], [straight, straightSteps - before]]);
  }
  for (const before of bendPlaces(diagonalSteps)) {
    walks.push([[diagonal, before], [straight, straightSteps], [diagonal, diagonalSteps - before]]);
  }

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

// Sideways has to mean the same side whichever way a route runs.
function sidewaysOf(across, down) {
  const facing = across > 0 || (across === 0 && down > 0) ? 1 : -1;
  const length = Math.hypot(across, down);
  return [(-down / length) * facing, (across / length) * facing];
}

function slopeOf(across, down) {
  if (across === 0) return 'down';
  if (down === 0) return 'across';
  return across * down > 0 ? 'falling' : 'rising';
}

// The middle of every step in pixels, and the direction in which lane 1 lies.
function stepsOf(points, cell) {
  return points.slice(1).map(([column, row], i) => {
    const [across, down] = [column - points[i][0], row - points[i][1]];
    const [sideX, sideY] = sidewaysOf(across, down);
    return {
      x: (column - across / 2) * cell,
      y: (row - down / 2) * cell,
      across,
      down,
      sideX,
      sideY,
      slope: slopeOf(across, down),
    };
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

// A line that doubles back on itself, which happens when a far lane meets a short piece.
function countSharpTurns(corners) {
  let sharp = 0;
  for (let i = 2; i < corners.length; i += 1) {
    const [[ax, ay], [bx, by], [cx, cy]] = corners.slice(i - 2, i + 1);
    const along = (bx - ax) * (cx - bx) + (by - ay) * (cy - by);
    if (along < 0.2 * Math.hypot(bx - ax, by - ay) * Math.hypot(cx - bx, cy - by)) sharp += 1;
  }
  return sharp;
}

// Finds a path for every route, one after the other. Each one avoids other stops, stop names, and
// lines that already run the same way. Crossing a line at an angle is fine.
export function drawWalks(routes, stops, labels, { cell, width, height }) {
  const stopById = new Map(stops.map((stop) => [stop.id, stop]));
  const names = createUsedSpace(width, height);
  for (const label of labels) names.markBox(label);
  const stopSpace = createUsedSpace(width, height);
  for (const stop of stops) stopSpace.markCircle(stop.column * cell, stop.row * cell, radiusOf(stop) + 5);
  const lines = {};
  for (const slope of ['down', 'across', 'falling', 'rising']) lines[slope] = createUsedSpace(width, height);

  return routes.map((route) => {
    const from = stopById.get(route.origin.id);
    const to = stopById.get(route.destination.id);
    const isAtOwnStop = (x, y) => [from, to].some((stop) =>
      Math.hypot(x - stop.column * cell, y - stop.row * cell) < radiusOf(stop) + cell);
    const isAtWrongStop = (x, y) => stopSpace.isUsed(x, y) && !isAtOwnStop(x, y);
    let best = null;

    for (const points of possibleWalks(from, to)) {
      const corners = keepCorners(points).map(([column, row]) => [column * cell, row * cell]);
      const steps = stepsOf(points, cell);
      for (const lane of LANES) {
        let cost = countBends(points) * 4 + lane * lane * 3;
        for (const { x, y, sideX, sideY, slope, across, down } of steps) {
          if (best && cost >= best.cost) break;
          const [laneX, laneY] = [x + sideX * lane * LINE_GAP, y + sideY * lane * LINE_GAP];
          if (names.isUsed(laneX, laneY)) cost += 40;
          const [endX, endY] = [laneX + (across * cell) / 2, laneY + (down * cell) / 2];
          if (isAtWrongStop(laneX, laneY) || isAtWrongStop(endX, endY)) cost += 150;
          if (lines[slope].isUsed(laneX, laneY)) cost += 10;
        }
        if (best && cost >= best.cost) continue;
        const lineCorners = shiftSideways(corners, lane * LINE_GAP);
        cost += countSharpTurns(lineCorners) * 60;
        if (!best || cost < best.cost) best = { corners: lineCorners, steps, lane, cost };
      }
    }

    for (const { x, y, sideX, sideY, slope, across, down } of best.steps) {
      const [laneX, laneY] = [x + sideX * best.lane * LINE_GAP, y + sideY * best.lane * LINE_GAP];
      // Circles at the middle and the end of every step leave no gaps along the line.
      lines[slope].markCircle(laneX, laneY, LINE_GAP - 1);
      lines[slope].markCircle(laneX + (across * cell) / 2, laneY + (down * cell) / 2, LINE_GAP - 1);
    }
    return { route, corners: best.corners };
  });
}
