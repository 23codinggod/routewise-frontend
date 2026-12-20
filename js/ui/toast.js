import { h } from './dom.js';
import { icon } from './icon.js';

const VISIBLE_MS = 4000;

export function showToast(message) {
  const toast = h('p', { class: 'toast' }, icon('check'), message);
  document.getElementById('toast-region').replaceChildren(toast);
  setTimeout(() => toast.remove(), VISIBLE_MS);
}
