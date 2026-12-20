import { createTraffic } from './animate.js';
import { drawNetwork } from './draw.js';
import { layOutNetwork } from './layout.js';

const NARROW_WIDTH = 640;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const usesStop = (route, stopId) => route.origin.id === stopId || route.destination.id === stopId;

export function createNetworkDiagram(container, { routes, delayedRouteIds, onStopChosen, signal }) {
  let parts = null;
  let traffic = null;
  let drawnWidth = 0;
  let mode = '';
  let chosenStopId = null;
  let isOnScreen = false;
  let isPaused = reducedMotion.matches;

  function updateTraffic() {
    if (isOnScreen && !isPaused) traffic?.start();
    else traffic?.stop();
    container.classList.toggle('is-parked', isPaused && reducedMotion.matches);
  }

  function updateHighlights() {
    const isShown = (route) =>
      (!mode || route.mode === mode) && (chosenStopId === null || usesStop(route, chosenStopId));
    const shownRoutes = routes.filter(isShown);

    parts.lines.forEach(({ route, element }, index) => {
      element.classList.toggle('is-dimmed', !isShown(route));
      parts.vehicles.children[index].classList.toggle('is-dimmed', !isShown(route));
    });
    for (const { stop, element } of parts.stops) {
      element.classList.toggle('is-dimmed', !shownRoutes.some((route) => usesStop(route, stop.id)));
      element.classList.toggle('is-chosen', stop.id === chosenStopId);
      element.setAttribute('aria-pressed', stop.id === chosenStopId);
    }
  }

  function chooseStop(stop) {
    chosenStopId = stop?.id ?? null;
    updateHighlights();
    onStopChosen(stop);
  }
  const toggleStop = (stop) => chooseStop(stop.id === chosenStopId ? null : stop);

  function draw() {
    const width = Math.round(container.clientWidth);
    if (width === 0 || width === drawnWidth) return;
    drawnWidth = width;

    const height = width < NARROW_WIDTH ? Math.max(760, width * 2) : Math.min(660, Math.max(560, width * 0.66));
    traffic?.stop();
    parts = drawNetwork(layOutNetwork(routes, { width, height }), { width, height, delayedRouteIds });
    container.replaceChildren(parts.drawing);

    for (const { stop, element } of parts.stops) {
      element.addEventListener('click', () => toggleStop(stop));
      element.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        toggleStop(stop);
      });
    }
    traffic = createTraffic(parts);
    updateHighlights();
    updateTraffic();
  }

  const resizing = new ResizeObserver(() => requestAnimationFrame(draw));
  const visibility = new IntersectionObserver((entries) => {
    // A fast scroll delivers several measurements at once. The last one is the newest.
    isOnScreen = entries.at(-1).isIntersecting;
    // Starts the one-time drawing animation the first time it is seen.
    if (entries.some((entry) => entry.intersectionRatio >= 0.25)) container.classList.add('is-drawn');
    updateTraffic();
  }, { threshold: [0, 0.25] });

  draw();
  resizing.observe(container);
  visibility.observe(container);
  signal.addEventListener('abort', () => {
    resizing.disconnect();
    visibility.disconnect();
    traffic?.stop();
  });

  return {
    clearStop() {
      const { element } = parts.stops.find(({ stop }) => stop.id === chosenStopId);
      chooseStop(null);
      element.focus();
    },
    showMode(nextMode) {
      mode = nextMode;
      updateHighlights();
    },
    setPaused(nextPaused) {
      isPaused = nextPaused;
      updateTraffic();
    },
    isPaused: () => isPaused,
  };
}
