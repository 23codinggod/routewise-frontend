import { h } from './dom.js';
import { REPORT_TYPES } from './format.js';
import { icon } from './icon.js';

export function reportBadge({ type, delayMinutes }) {
  const { label, icon: iconName } = REPORT_TYPES.find(({ value }) => value === type);
  return h('span', { class: `badge tabular ${type === 'clear' ? '' : 'badge--signal'}` },
    icon(iconName),
    // 0 minutes means that the reporter did not say how long.
    delayMinutes > 0 ? `${label}, ${delayMinutes} min` : label);
}
