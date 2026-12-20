export const MODES = [
  { value: 'trotro', label: 'Tro-tro' },
  { value: 'shared_taxi', label: 'Shared taxi' },
  { value: 'bus', label: 'Bus' },
];

export function modeLabel(mode) {
  return MODES.find(({ value }) => value === mode).label;
}

export function formatFare(fareGhs) {
  return fareGhs.toFixed(2);
}

export function journeyName(route) {
  return `${route.origin.name} to ${route.destination.name}`;
}

const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

export function timeAgo(timestamp) {
  const minutes = Math.round((Date.now() - new Date(timestamp)) / 60_000);
  if (minutes < 60) return relativeTime.format(-minutes, 'minute');
  if (minutes < 24 * 60) return relativeTime.format(-Math.round(minutes / 60), 'hour');
  return relativeTime.format(-Math.round(minutes / (24 * 60)), 'day');
}
