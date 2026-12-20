import { ApiError } from '../api/client.js';
import { getLatestReports } from '../api/reports.js';
import { searchRoutes } from '../api/routes.js';
import { isCurrent } from '../state/delays.js';
import { h } from '../ui/dom.js';
import { choiceField, selectField } from '../ui/formField.js';
import { journeyName, modeLabel, REPORT_TYPES } from '../ui/format.js';
import { loadInto } from '../ui/loadInto.js';
import { reportList } from '../ui/reportList.js';
import { statusPanel } from '../ui/statusPanel.js';

// The most the API gives in one answer.
const REPORTS_LOADED = 100;
const REPORTS_PER_STEP = 10;

function createFilters(query) {
  const type = choiceField({
    name: 'type',
    legend: 'Type of report',
    value: REPORT_TYPES.some(({ value }) => value === query.get('type')) ? query.get('type') : '',
    options: [{ value: '', label: 'All' }, ...REPORT_TYPES],
  });

  const routeId = /^\d+$/.test(query.get('route')) ? query.get('route') : '';
  const route = selectField({
    name: 'route',
    label: 'Route',
    value: routeId,
    options: [{ value: '', label: 'All routes' }, ...(routeId ? [{ value: routeId, label: 'Chosen route' }] : [])],
  });
  searchRoutes().then(
    (routes) => {
      for (const transitRoute of routes) {
        const label = `${journeyName(transitRoute)}, ${modeLabel(transitRoute.mode).toLowerCase()}`;
        if (String(transitRoute.id) === routeId) route.input.options[1].textContent = label;
        else route.input.append(h('option', { value: transitRoute.id }, label));
      }
    },
    (error) => {
      // The reports are still useful when only the list of routes failed to load.
      if (!(error instanceof ApiError)) throw error;
    },
  );
  return { type, route };
}

function reportGroup(title, reports) {
  return reports.length > 0 && h('section', { class: 'board' },
    h('h2', {}, title),
    reportList(reports, { showJourney: true }));
}

export function render({ query, signal }) {
  const { type, route } = createFilters(query);
  const summary = h('p', { class: 'delays__summary tabular', role: 'status' });
  const results = h('div', { class: 'delays__results' });
  let reports = null;
  let shownCount = REPORTS_PER_STEP;
  let latestLoad = 0;

  function rememberFilters() {
    const filters = new URLSearchParams();
    if (type.getValue()) filters.set('type', type.getValue());
    if (route.getValue()) filters.set('route', route.getValue());
    history.replaceState(null, '', filters.size > 0 ? `#/delays?${filters}` : '#/delays');
  }

  function nothingFound() {
    if (type.getValue() || route.getValue()) {
      return statusPanel({
        title: 'No reports match',
        text: 'No recent report fits what you chose. Try another type or another route.',
        action: h('button', { class: 'button button--primary', type: 'button', onclick: clearFilters }, 'Show all reports'),
      });
    }
    return statusPanel({
      title: 'No reports yet',
      text: 'Open a route you are on now and tell other commuters what you see.',
      action: h('a', { class: 'button button--primary', href: '#/routes' }, 'Find a route'),
    });
  }

  function showReports() {
    const matches = reports.filter((report) => !type.getValue() || report.type === type.getValue());
    summary.textContent = `${matches.length} ${matches.length === 1 ? 'report' : 'reports'}`;
    if (matches.length === 0) return [nothingFound()];

    const shown = matches.slice(0, shownCount);
    const left = matches.length - shown.length;
    return [
      reportGroup('In the last 3 hours', shown.filter(isCurrent)),
      reportGroup('Earlier', shown.filter((report) => !isCurrent(report))),
      left > 0 && h('button', { class: 'button button--wide', type: 'button', onclick: showMore },
        `Show ${Math.min(left, REPORTS_PER_STEP)} more`),
    ].filter(Boolean);
  }

  function showMore() {
    const firstNew = shownCount;
    shownCount += REPORTS_PER_STEP;
    results.replaceChildren(...showReports());
    results.querySelectorAll('.report a')[firstNew].focus();
  }

  function load() {
    latestLoad += 1;
    const thisLoad = latestLoad;
    reports = null;
    summary.textContent = '';
    loadInto(results, {
      load: () => getLatestReports({
        limit: REPORTS_LOADED, ...(route.getValue() && { routeId: route.getValue() }),
      }),
      skeleton: () => Array.from({ length: 4 }, () =>
        h('div', { class: 'skeleton skeleton--report', 'aria-hidden': 'true' })),
      show(latest) {
        reports = latest;
        return showReports();
      },
      // A slow answer for an older route must not replace a newer one.
      signal: { get aborted() { return signal.aborted || thisLoad !== latestLoad; } },
    });
  }

  function clearFilters() {
    type.input.checked = true;
    route.input.value = '';
    applyRoute();
    type.input.focus();
  }

  function applyType() {
    shownCount = REPORTS_PER_STEP;
    rememberFilters();
    // While reports are loading, or failed to load, there is nothing to filter yet.
    if (reports) results.replaceChildren(...showReports());
  }

  function applyRoute() {
    shownCount = REPORTS_PER_STEP;
    rememberFilters();
    load();
  }

  type.element.addEventListener('change', applyType);
  route.element.addEventListener('change', applyRoute);
  load();

  return {
    title: 'Live delays',
    element: h('div', { class: 'container page page--delays' },
      h('div', { class: 'page-header' },
        h('h1', {}, 'Live delays'),
        h('p', { class: 'lead' }, 'What commuters see on the road and at the station, newest first.')),
      h('form', { class: 'delays__filters', role: 'search', 'aria-label': 'Reports', onsubmit: (event) => event.preventDefault() },
        type.element, route.element),
      summary,
      results),
  };
}
