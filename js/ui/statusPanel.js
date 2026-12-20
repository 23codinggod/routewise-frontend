import { h } from './dom.js';

export function statusPanel({ title, text, action }) {
  return h('div', { class: 'status-panel' }, h('h2', {}, title), h('p', {}, text), action);
}
