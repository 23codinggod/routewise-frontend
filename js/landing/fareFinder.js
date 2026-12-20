import { searchRoutes } from '../api/routes.js';
import { h } from '../ui/dom.js';
import { fareWithCurrency, formatFare, journeyName } from '../ui/format.js';
import { icon } from '../ui/icon.js';
import { loadInto } from '../ui/loadInto.js';

const STARTING_BUDGET = 8;
const ROWS_SHOWN = 5;

function showFinder(routes) {
  if (routes.length === 0) return [h('p', { class: 'muted' }, 'No routes have been approved yet.')];

  const byFare = routes.toSorted((a, b) => b.fareGhs - a.fareGhs);
  const highest = Math.ceil(byFare[0].fareGhs);
  const lowest = Math.ceil(byFare.at(-1).fareGhs);

  const amount = h('output', { class: 'fare-finder__amount tabular', for: 'budget' });
  const count = h('p', { class: 'fare-finder__count tabular' });
  const allLink = h('a', { class: 'text-link' }, 'See them all');
  const list = h('ul', { class: 'fare-finder__routes' });
  const slider = h('input', {
    class: 'slider', id: 'budget', type: 'range', min: lowest, max: highest, step: 0.5, value: STARTING_BUDGET,
    oninput: update,
  });

  function update() {
    const budget = Number(slider.value);
    const affordable = byFare.filter((route) => route.fareGhs <= budget);

    slider.style.setProperty('--filled', `${((budget - lowest) / (highest - lowest || 1)) * 100}%`);
    slider.setAttribute('aria-valuetext', `GH₵${formatFare(budget)}`);
    amount.replaceChildren(...fareWithCurrency(budget));
    count.textContent = `${affordable.length} of ${routes.length} routes`;
    allLink.href = `#/routes?maxFare=${budget}`;
    list.replaceChildren(...affordable.slice(0, ROWS_SHOWN).map((route) =>
      h('li', {}, h('a', { href: `#/routes/${route.id}` },
        icon(route.mode),
        h('span', {}, journeyName(route)),
        h('span', { class: 'tabular' }, formatFare(route.fareGhs))))));
  }

  update();
  return [
    h('div', { class: 'fare-finder__control' },
      h('label', { for: 'budget' }, 'The most I want to pay'),
      amount,
      slider,
      h('div', { class: 'fare-finder__summary' }, count, allLink)),
    list,
  ];
}

export function fareFinder(signal) {
  const content = h('div', { class: 'fare-finder' });
  loadInto(content, {
    load: () => searchRoutes(),
    skeleton: () => [h('div', { class: 'skeleton skeleton--finder', 'aria-hidden': 'true' })],
    show: showFinder,
    signal,
  });
  return h('section', { class: 'cell cell--finder' },
    h('h3', {}, 'How far does your money go?'),
    content);
}
