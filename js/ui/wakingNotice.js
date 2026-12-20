import { onServerWaiting } from '../api/client.js';
import { h } from './dom.js';

export function mountWakingNotice(region) {
  onServerWaiting((isWaiting) => {
    if (!isWaiting) region.replaceChildren();
    else if (!region.hasChildNodes()) {
      region.append(h('p', { class: 'container' },
        h('span', { class: 'waking__dot' }),
        'Waking the server. The first visit of the day can take about a minute.'));
    }
  });
}
