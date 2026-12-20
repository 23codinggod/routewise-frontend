import { svg } from '../ui/dom.js';

// A trip that takes 50 minutes in real life takes 10 seconds here.
const MS_PER_MINUTE = 200;
const CAR_LENGTHS = { trotro: 21, shared_taxi: 16, bus: 28 };
const CAR_WIDTH = 13;

// One small car per route, going back and forth along its line at a speed set by the real travel time.
export function createTraffic({ lines, vehicles }) {
  const cars = lines.map(({ route, element, stroke }, index) => {
    const carLength = CAR_LENGTHS[route.mode];
    const car = svg('rect', {
      class: `network-car ${element.classList.contains('is-delayed') ? 'is-delayed' : ''}`,
      x: -carLength / 2, y: -CAR_WIDTH / 2, width: carLength, height: CAR_WIDTH, rx: 4.5,
    });
    vehicles.append(car);
    return {
      car,
      stroke,
      length: stroke.getTotalLength(),
      tripTime: route.travelMinutes * MS_PER_MINUTE,
      // Spreads the starting points, so the cars do not all leave together.
      headStart: ((index * 0.37) % 1) * 2,
    };
  });

  let elapsed = 0;
  let lastFrame = null;
  let frameRequest = null;

  function move() {
    for (const { car, stroke, length, tripTime, headStart } of cars) {
      const progress = (elapsed / tripTime + headStart) % 2;
      const distance = (progress < 1 ? progress : 2 - progress) * length;
      const here = stroke.getPointAtLength(distance);
      const ahead = stroke.getPointAtLength(Math.min(distance + 1, length));
      const behind = stroke.getPointAtLength(Math.max(distance - 1, 0));
      const angle = Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * (180 / Math.PI);
      car.setAttribute('transform', `translate(${here.x} ${here.y}) rotate(${angle})`);
    }
  }

  function nextFrame(time) {
    if (lastFrame !== null) elapsed += time - lastFrame;
    lastFrame = time;
    move();
    frameRequest = requestAnimationFrame(nextFrame);
  }

  move();
  return {
    start() {
      if (frameRequest === null) frameRequest = requestAnimationFrame(nextFrame);
    },
    stop() {
      cancelAnimationFrame(frameRequest);
      frameRequest = null;
      lastFrame = null;
    },
  };
}
