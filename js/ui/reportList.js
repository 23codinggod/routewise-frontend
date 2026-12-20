import { h } from './dom.js';
import { journeyName, timeAgo } from './format.js';
import { icon } from './icon.js';

const TYPES = {
  traffic: { label: 'Traffic', icon: 'alert' },
  queue: { label: 'Queue', icon: 'queue' },
  delay: { label: 'Delay', icon: 'clock' },
  clear: { label: 'Clear', icon: 'check' },
};

function reportItem(report, showJourney) {
  const type = TYPES[report.type];
  const isDelayed = report.delayMinutes > 0;
  return h('li', { class: 'report' },
    h('span', { class: `report__icon ${isDelayed ? 'report__icon--delayed' : ''}` }, icon(type.icon)),
    h('div', { class: 'report__body' },
      h('p', { class: 'report__title' },
        showJourney && h('a', { href: `#/routes/${report.routeId}` }, journeyName(report)),
        h('span', { class: `tabular ${isDelayed ? 'report__delay' : ''}` },
          isDelayed ? `${type.label}, ${report.delayMinutes} min` : type.label)),
      report.note && h('p', { class: 'report__note' }, report.note),
      h('p', { class: 'report__meta' },
        `${timeAgo(report.createdAt)}${report.reporterName ? ` by ${report.reporterName}` : ''}`)));
}

export function reportList(reports, { showJourney = false } = {}) {
  return h('ul', { class: 'report-list' }, reports.map((report) => reportItem(report, showJourney)));
}
