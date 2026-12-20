import { h } from './dom.js';

export const MODES = [
  { value: 'trotro', label: 'Tro-tro' },
  { value: 'shared_taxi', label: 'Shared taxi' },
  { value: 'bus', label: 'Bus' },
];

export const REPORT_TYPES = [
  { value: 'traffic', label: 'Traffic', icon: 'alert' },
  { value: 'queue', label: 'Queue', icon: 'queue' },
  { value: 'delay', label: 'Delay', icon: 'clock' },
  { value: 'clear', label: 'Clear', icon: 'check' },
];

export function modeLabel(mode) {
  return MODES.find(({ value }) => value === mode).label;
}

export function formatFare(fareGhs) {
  return fareGhs.toFixed(2);
}

// For large type, where the currency is set smaller than the amount.
export function fareWithCurrency(fareGhs) {
  return [h('span', { class: 'currency' }, 'GH₵'), formatFare(fareGhs)];
}

export function journeyName(route) {
  return `${route.origin.name} to ${route.destination.name}`;
}

const relativeTime = new Intl.RelativeTimeFormat('en-GB', { numeric: 'auto', style: 'short' });

export function timeAgo(timestamp) {
  // Rounded down, so a report from the last 3 hours never says "3 hr ago".
  const minutes = Math.floor((Date.now() - new Date(timestamp)) / 60_000);
  // Also covers a device clock that runs behind the server's.
  if (minutes < 1) return 'just now';
  if (minutes < 60) return relativeTime.format(-minutes, 'minute');
  if (minutes < 24 * 60) return relativeTime.format(-Math.floor(minutes / 60), 'hour');
  return relativeTime.format(-Math.floor(minutes / (24 * 60)), 'day');
}
