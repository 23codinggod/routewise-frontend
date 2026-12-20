import { radiusOf } from './stops.js';

const LABEL_HEIGHT = 20;
const LABEL_GAP = 7;
// Space around a name, so that a passing car does not touch it.
const CAR_ROOM = 3;
// How far to the left or right a name above or below its stop may slide.
const SLIDE = 18;

function overlaps(a, b) {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

function isNear(label, { x, y }) {
  return x > label.left - CAR_ROOM && x < label.right + CAR_ROOM
    && y > label.top - CAR_ROOM && y < label.bottom + CAR_ROOM;
}

export function withCarRoom({ left, right, top, bottom }) {
  return { left: left - CAR_ROOM, right: right + CAR_ROOM, top: top - CAR_ROOM, bottom: bottom + CAR_ROOM };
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
    box('middle', stop.x + SLIDE, stop.y - above - 3),
    box('middle', stop.x - SLIDE, stop.y - above - 3),
    box('middle', stop.x + SLIDE, stop.y + above + 3),
    box('middle', stop.x - SLIDE, stop.y + above + 3),
  ];
}

// samples are points along every line.
export function placeLabels(stops, samples, { width, height, letterWidth }) {
  const stopBoxes = stops.map((stop) => {
    const radius = radiusOf(stop);
    return {
      left: stop.x - radius, right: stop.x + radius, top: stop.y - radius, bottom: stop.y + radius,
    };
  });
  const labels = new Map();

  // These faults stay the same however the other names are placed, so they are counted once.
  const judge = (label, nearby, order) => {
    const isOutside = label.left < 0 || label.right > width || label.top < 0 || label.bottom > height;
    const coveredStops = stopBoxes.filter((box) => overlaps(label, box)).length;
    const coveredLines = nearby.filter((sample) => isNear(label, sample)).length;
    return {
      ...label,
      isCrossed: coveredLines > 0,
      fixedCost: isOutside * 1000 + coveredStops * 500 + coveredLines * 10 + order,
    };
  };

  const choicesByStop = new Map(stops.map((stop) => {
    const labelWidth = stop.name.length * letterWidth + 8;
    const reach = labelWidth + 40;
    const nearby = samples.filter(({ x, y }) => Math.abs(x - stop.x) < reach && Math.abs(y - stop.y) < 60);
    return [stop.id, labelChoices(stop, labelWidth).map((label, order) => judge(label, nearby, order))];
  }));
  const labelsHit = (label, stop) =>
    [...labels].filter(([id, other]) => id !== stop.id && overlaps(label, other)).length;

  // The first round can only avoid labels that are already placed. The next ones correct that.
  for (let round = 0; round < 3; round += 1) {
    for (const stop of stops) {
      const choices = choicesByStop.get(stop.id)
        .map((label) => ({ ...label, cost: label.fixedCost + labelsHit(label, stop) * 500 }));
      labels.set(stop.id, choices.reduce((best, choice) => (choice.cost < best.cost ? choice : best)));
    }
  }
  return labels;
}
