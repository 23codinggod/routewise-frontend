import { getUser } from '../state/session.js';
import { h } from '../ui/dom.js';
import { icon } from '../ui/icon.js';
import { photoSlot } from '../ui/photoSlot.js';
import { fareFinder } from './fareFinder.js';

function savedCell() {
  return h('section', { class: 'cell cell--saved' },
    h('div', { class: 'stub-row', 'aria-hidden': 'true' },
      ['trotro', 'bus', 'shared_taxi'].map((mode) =>
        h('div', { class: 'stub-row__stub' }, icon(mode), h('span', { class: 'punch punch--done' }, icon('check'))))),
    h('h3', {}, 'Punch the routes you take'),
    h('p', {}, 'Saved tickets stay on one page, ready for the morning.'),
    getUser()
      ? h('a', { class: 'text-link', href: '#/saved' }, 'Open my saved routes')
      : h('a', { class: 'text-link', href: '#/register' }, 'Create an account to save'));
}

function contributionCell() {
  const stages = [
    ['plus', 'You send the fare, the time and a peak-hour note'],
    ['clock', 'An admin checks it'],
    ['check', 'It joins the directory'],
  ];
  return h('section', { class: 'cell cell--contribute' },
    h('h3', {}, 'Is your route missing?'),
    h('ol', { class: 'stages' }, stages.map(([iconName, text]) => h('li', {}, h('span', {}, icon(iconName)), text))),
    h('a', { class: 'text-link', href: '#/contribute' }, 'Add a route'));
}

export function features(signal) {
  return h('section', { class: 'container features' },
    h('h2', {}, 'Pay the usual fare. ',
      h('span', { class: 'headline-muted' }, 'Help the next person do the same.')),
    h('div', { class: 'bento' },
      fareFinder(signal),
      savedCell(),
      contributionCell(),
      photoSlot({ name: 'station', alt: 'Tro-tros loading at a station in Accra', className: 'cell--photo' })));
}
