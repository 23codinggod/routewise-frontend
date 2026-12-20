import { ApiError } from '../api/client.js';
import { getLatestReports } from '../api/reports.js';
import { searchRoutes } from '../api/routes.js';
import { createNetworkDiagram } from '../diagram/networkDiagram.js';
import { h } from '../ui/dom.js';
import { choiceField } from '../ui/formField.js';
import { fareWithCurrency, formatFare, modeLabel, MODES } from '../ui/format.js';
import { icon } from '../ui/icon.js';
import { loadInto } from '../ui/loadInto.js';

const DELAY_COUNTS_FOR_MS = 3 * 60 * 60_000;

// A route is red while its newest report still says there is a delay.
function findDelayedRouteIds(reports) {
  const newest = new Map();
  for (const report of reports) {
    if (!newest.has(report.routeId)) newest.set(report.routeId, report);
  }
  return new Set([...newest.values()]
    .filter((report) => report.delayMinutes > 0 && Date.now() - new Date(report.createdAt) < DELAY_COUNTS_FOR_MS)
    .map((report) => report.routeId));
}

async function getReportsOrNone() {
  try {
    return await getLatestReports({ limit: 50 });
  } catch (error) {
    // The diagram is still right without reports. It only loses the red lines.
    if (error instanceof ApiError) return [];
    throw error;
  }
}

async function loadNetwork() {
  const [routes, reports] = await Promise.all([searchRoutes(), getReportsOrNone()]);
  return { routes, delayedRouteIds: findDelayedRouteIds(reports) };
}

function legend(hasDelays) {
  return h('ul', { class: 'legend' },
    MODES.map(({ value, label }) =>
      h('li', {}, h('span', { class: `legend__line legend__line--${value}` }), label)),
    hasDelays && h('li', {},
      h('span', { class: 'legend__line legend__line--delayed' }), 'Delay reported in the last 3 hours'));
}

function stopBoard(stop, routes, onClose) {
  const routesHere = routes.filter(({ origin, destination }) => origin.id === stop.id || destination.id === stop.id);
  return [
    h('div', { class: 'stop-board__header' },
      h('h3', {}, stop.name),
      h('button', {
        class: 'icon-button', type: 'button', 'aria-label': 'Show every stop', onclick: onClose,
      }, icon('close'))),
    h('ul', { class: 'stop-board__routes' }, routesHere.map((route) =>
      h('li', {}, h('a', { href: `#/routes/${route.id}` },
        icon(route.mode),
        h('span', {},
          h('span', { class: 'visually-hidden' }, `${modeLabel(route.mode)} `),
          route.origin.id === stop.id ? `to ${route.destination.name}` : `from ${route.origin.name}`,
          h('small', { class: 'tabular' }, `${route.travelMinutes} min`)),
        h('span', { class: 'stop-board__fare tabular' }, `GH₵${formatFare(route.fareGhs)}`))))),
  ];
}

function figure(value, label) {
  return h('div', { class: 'figure' }, h('dt', {}, label), h('dd', { class: 'tabular' }, value));
}

function networkFigures(routes) {
  const places = new Set(routes.flatMap(({ origin, destination }) => [origin.id, destination.id]));
  return h('dl', { class: 'figures' },
    figure(routes.length, 'approved routes'),
    figure(places.size, 'places covered'),
    MODES.map(({ value, label }) =>
      figure(routes.filter((route) => route.mode === value).length, `${label.toLowerCase()} routes`)),
    figure(fareWithCurrency(Math.min(...routes.map((route) => route.fareGhs))), 'lowest fare'));
}

function showNetwork({ routes, delayedRouteIds }, signal) {
  if (routes.length === 0) return [h('p', { class: 'muted' }, 'No routes have been approved yet.')];

  // Places added by commuters have no coordinates yet, so they cannot be drawn.
  const drawnRoutes = routes.filter(({ origin, destination }) =>
    origin.latitude !== null && destination.latitude !== null);
  const canvas = h('div', { class: 'network__canvas' });
  const board = h('div', { class: 'stop-board', 'aria-live': 'polite' });

  function showHint() {
    board.replaceChildren(
      h('h3', {}, 'Choose a stop'),
      h('p', { class: 'muted' }, 'See every car that goes there, with the fare.'),
      legend(delayedRouteIds.size > 0));
  }

  showHint();
  const diagram = createNetworkDiagram(canvas, {
    routes: drawnRoutes,
    delayedRouteIds,
    signal,
    onStopChosen(stop) {
      if (stop) board.replaceChildren(...stopBoard(stop, drawnRoutes, diagram.clearStop));
      else showHint();
    },
  });

  const modeFilter = choiceField({
    name: 'network-mode',
    legend: 'Show',
    value: '',
    options: [{ value: '', label: 'All' }, ...MODES],
  });
  modeFilter.element.addEventListener('change', () => diagram.showMode(modeFilter.getValue()));

  const pauseButton = h('button', {
    class: 'button network__pause',
    type: 'button',
    onclick() {
      diagram.setPaused(!diagram.isPaused());
      describePauseButton();
    },
  });
  function describePauseButton() {
    const isPaused = diagram.isPaused();
    pauseButton.replaceChildren(icon(isPaused ? 'play' : 'pause'), isPaused ? 'Play' : 'Pause');
  }
  describePauseButton();

  return [
    h('div', { class: 'network__layout' },
      h('div', { class: 'network__controls' }, modeFilter.element, pauseButton),
      canvas,
      board),
    h('p', { class: 'network__caption' },
      'Stops are placed roughly. Lines show connections, not roads. '
      + 'Cars move at the pace of the real trip: 50 minutes takes 10 seconds here.'),
    networkFigures(routes),
  ];
}

export function network(signal) {
  const content = h('div', { class: 'network__content' });
  loadInto(content, {
    load: loadNetwork,
    skeleton: () => [h('div', { class: 'skeleton skeleton--network', 'aria-hidden': 'true' })],
    show: (data) => showNetwork(data, signal),
    signal,
  });
  return h('section', { class: 'network' },
    h('div', { class: 'container' },
      h('h2', {}, 'Who goes where. ', h('span', { class: 'headline-muted' }, 'Drawn from the live directory.')),
      content));
}
