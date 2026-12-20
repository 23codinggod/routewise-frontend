import { getStats } from '../../api/admin.js';
import { adminTabs } from '../../ui/adminTabs.js';
import { h } from '../../ui/dom.js';
import { hourChart } from '../../ui/hourChart.js';
import { loadInto } from '../../ui/loadInto.js';

function waitingPanel(count) {
  return h('section', { class: `waiting ${count === 0 ? 'waiting--none' : ''}` },
    h('h2', {},
      h('span', { class: 'waiting__count tabular' }, count),
      ` ${count === 1 ? 'route is' : 'routes are'} waiting for review`),
    count > 0 && h('a', { class: 'button button--on-yellow button--large', href: '#/admin/routes' }, 'Check routes'));
}

function total(label, count, note) {
  return h('div', { class: 'totals__item' },
    h('dt', {}, label),
    h('dd', { class: 'totals__count tabular' }, count),
    h('dd', { class: 'muted small' }, note));
}

function showStats({ totalRoutes, pendingRoutes, delayUpdates, activeCommuters, reportsByHour }) {
  return [
    waitingPanel(pendingRoutes),
    h('dl', { class: 'totals' },
      total('Total routes', totalRoutes, 'Approved and open to commuters'),
      total('Delay updates', delayUpdates, 'Every report so far, flagged ones too'),
      total('Active commuters', activeCommuters, 'Used their account in the last 30 days')),
    h('section', { class: 'by-hour' },
      h('h2', {}, 'Reports by hour of the day'),
      reportsByHour.some(({ reports }) => reports > 0)
        ? hourChart(reportsByHour)
        : h('p', {}, 'No reports to show yet. The chart appears after the first one.'),
      h('p', { class: 'muted small' }, 'All days together, in Accra time. Flagged reports are left out.')),
  ];
}

export function render({ signal }) {
  const content = h('div', { class: 'overview' });
  loadInto(content, {
    load: getStats,
    skeleton: () => ['waiting', 'report', 'guide'].map((part) =>
      h('div', { class: `skeleton skeleton--${part}`, 'aria-hidden': 'true' })),
    show: showStats,
    signal,
  });

  return {
    title: 'Admin overview',
    element: h('div', { class: 'container page page--admin' },
      adminTabs('#/admin'),
      h('div', { class: 'page-header' }, h('h1', {}, 'Overview')),
      content),
  };
}
