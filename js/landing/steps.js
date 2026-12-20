import { h } from '../ui/dom.js';

const STEPS = [
  {
    title: 'Search your journey',
    text: 'Type where you are and where you are going. You can also search by type of car or by how much you want to pay.',
  },
  {
    title: 'Check the fare and the peak hours',
    text: 'Every ticket has the usual fare and the travel time. Open it to read where the road slows down and when.',
  },
  {
    title: 'Save the ones you take',
    text: 'Log in and press the bookmark on a ticket. Your routes stay together on one page.',
  },
];

export function steps() {
  return h('section', { class: 'container steps' },
    h('h2', { class: 'steps__heading' },
      'Three checks ', h('span', { class: 'headline-muted' }, 'before the station.')),
    h('ol', { class: 'steps__list' }, STEPS.map(({ title, text }, index) =>
      h('li', { class: 'step' },
        h('span', { class: 'step__number tabular', 'aria-hidden': 'true' }, index + 1),
        h('div', {}, h('h3', {}, title), h('p', { class: 'muted' }, text))))));
}
