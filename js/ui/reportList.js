import { isCurrent } from '../state/delays.js';
import { h } from './dom.js';
import { journeyName, timeAgo } from './format.js';
import { reportBadge } from './reportBadge.js';

function reportItem(report, showJourney) {
  return h('li', { class: 'report' },
    showJourney && h('p', { class: 'report__journey' },
      h('a', { href: `#/routes/${report.routeId}` }, journeyName(report))),
    reportBadge(report),
    report.note && h('p', { class: 'report__note' }, report.note),
    h('p', { class: 'report__meta tabular' },
      h('span', {}, `${timeAgo(report.createdAt)}${report.reporterName ? ` by ${report.reporterName}` : ''}`),
      isCurrent(report)
        ? h('span', { class: 'freshness freshness--current' }, 'Current')
        : h('span', { class: 'freshness' }, 'May have changed')));
}

export function reportList(reports, { showJourney = false } = {}) {
  return h('ul', { class: 'report-list' }, reports.map((report) => reportItem(report, showJourney)));
}
