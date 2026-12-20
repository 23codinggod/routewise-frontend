import { searchRoutes } from '../api/routes.js';
import { createRouteMap } from '../map/routeMap.js';
import { h } from '../ui/dom.js';
import { areaField, choiceField, textField } from '../ui/formField.js';
import { formatFare, journeyName, MODES } from '../ui/format.js';
import { icon } from '../ui/icon.js';
import { loadInto } from '../ui/loadInto.js';
import { ticketSkeletons } from '../ui/skeleton.js';
import { statusPanel } from '../ui/statusPanel.js';
import { routeTicket } from '../ui/ticket.js';

const TICKETS_PER_STEP = 10;
const TYPING_PAUSE_MS = 350;
const FILTER_NAMES = ['origin', 'destination', 'mode', 'minFare', 'maxFare'];

const SORTS = {
  name: { label: 'Origin, A to Z', compare: (a, b) => journeyName(a).localeCompare(journeyName(b)) },
  cheapest: { label: 'Lowest fare first', compare: (a, b) => a.fareGhs - b.fareGhs },
  dearest: { label: 'Highest fare first', compare: (a, b) => b.fareGhs - a.fareGhs },
  quickest: { label: 'Shortest trip first', compare: (a, b) => a.travelMinutes - b.travelMinutes },
};

function sortSelect(value) {
  const select = h('select', { class: 'input', id: 'sort', name: 'sort' },
    Object.entries(SORTS).map(([key, { label }]) =>
      h('option', { value: key, selected: key === value }, label)));
  return h('div', { class: 'field' },
    h('label', { class: 'field__label', for: 'sort' }, 'Sort by'),
    h('div', { class: 'field__control field__control--select' }, select, icon('chevron-down')));
}

function createFilterForm(query) {
  const origin = areaField({ name: 'origin', label: 'From', placeholder: 'Circle', value: query.get('origin') });
  const destination = areaField({
    name: 'destination', label: 'To', placeholder: 'Madina', value: query.get('destination'),
  });
  const fareAttributes = { type: 'number', inputmode: 'decimal', min: 0, step: 'any', prefix: 'GH₵' };

  function swapPlaces() {
    [origin.input.value, destination.input.value] = [destination.input.value, origin.input.value];
    form.dispatchEvent(new Event('change'));
  }

  const form = h('form', { class: 'filters', role: 'search', 'aria-label': 'Routes' },
    h('div', { class: 'filters__places' },
      origin.element,
      h('button', { class: 'icon-button', type: 'button', 'aria-label': 'Swap from and to', onclick: swapPlaces },
        icon('swap')),
      destination.element),
    h('details', { class: 'filters__more', open: matchMedia('(min-width: 900px)').matches },
      h('summary', {}, 'Type of car, fare and order', icon('chevron-down')),
      h('div', { class: 'filters__grid' },
        choiceField({
          name: 'mode',
          legend: 'Type of car',
          value: query.get('mode') ?? '',
          options: [
            { value: '', label: 'All' },
            ...MODES.map((mode) => ({ ...mode, icon: mode.value })),
          ],
        }).element,
        h('div', { class: 'filters__fares' },
          textField({ name: 'minFare', label: 'Lowest fare', value: query.get('minFare'), ...fareAttributes }).element,
          textField({ name: 'maxFare', label: 'Highest fare', value: query.get('maxFare'), ...fareAttributes }).element),
        sortSelect(query.get('sort')))));
  return form;
}

function readFilters(form) {
  const entries = [...new FormData(form)].map(([name, value]) => [name, value.trim()]);
  return Object.fromEntries(entries.filter(([name, value]) => FILTER_NAMES.includes(name) && value));
}

function resultSummary(routes) {
  const count = `${routes.length} ${routes.length === 1 ? 'route' : 'routes'}`;
  if (routes.length < 2) return count;
  const fares = routes.map((route) => route.fareGhs);
  return `${count}, from GH₵${formatFare(Math.min(...fares))} to GH₵${formatFare(Math.max(...fares))}`;
}

export function render({ query, signal }) {
  const form = createFilterForm(query);
  const summary = h('p', { class: 'directory__summary tabular', role: 'status' });
  const list = h('div', { class: 'ticket-list' });
  const mapPanel = h('div', { class: 'map-panel' });
  const results = h('div', { class: 'directory', 'data-view': 'list' }, list, mapPanel);
  const map = createRouteMap(mapPanel, signal);
  let latestSearch = 0;
  let searchedHash = null;

  function noMatches() {
    return statusPanel({
      title: 'No routes match this search',
      text: 'Try only one place, or a wider fare range. If you know this route, you can add it.',
      action: h('div', { class: 'button-row' },
        h('button', { class: 'button button--primary', type: 'button', onclick: clearFilters }, 'Clear the search'),
        h('a', { class: 'button', href: '#/contribute' }, 'Add a route')),
    });
  }

  function showTickets(routes) {
    if (routes.length === 0) return [noMatches()];

    const items = h('div', { class: 'ticket-list' });
    const moreButton = h('button', { class: 'button button--wide', type: 'button', onclick: showMore });

    function showMore() {
      const shown = items.childElementCount;
      const next = routes.slice(shown, shown + TICKETS_PER_STEP).map((route) => {
        const ticket = routeTicket(route, { heading: 'h2', signal });
        ticket.addEventListener('mouseenter', () => map.highlight(route.id));
        ticket.addEventListener('focusin', () => map.highlight(route.id));
        return ticket;
      });
      items.append(...next);

      const left = routes.length - items.childElementCount;
      moreButton.hidden = left === 0;
      moreButton.textContent = `Show ${Math.min(left, TICKETS_PER_STEP)} more`;
      if (shown > 0) next[0].querySelector('a').focus();
    }

    showMore();
    return [items, moreButton];
  }

  function search() {
    const filters = readFilters(form);
    const sort = new FormData(form).get('sort');

    // Keeps the search in the address, so it survives a refresh and can be shared.
    const address = new URLSearchParams(filters);
    if (sort !== 'name') address.set('sort', sort);
    const hash = address.size > 0 ? `#/routes?${address}` : '#/routes';
    // Leaving a text box also counts as a change. Searching again would replace the list just as
    // someone presses a ticket in it.
    if (hash === searchedHash) return;
    searchedHash = hash;
    history.replaceState(null, '', hash);

    latestSearch += 1;
    const thisSearch = latestSearch;
    summary.textContent = '';
    loadInto(list, {
      load: async () => (await searchRoutes(filters)).toSorted(SORTS[sort].compare),
      skeleton: () => ticketSkeletons(5),
      show(routes) {
        summary.textContent = resultSummary(routes);
        map.show(routes);
        return showTickets(routes);
      },
      // A slow answer to an older search must not replace a newer one.
      signal: { get aborted() { return signal.aborted || thisSearch !== latestSearch; } },
    });
  }

  function clearFilters() {
    for (const input of form.querySelectorAll('input:not([type="radio"])')) input.value = '';
    form.querySelector('input[name="mode"][value=""]').checked = true;
    search();
    form.querySelector('input').focus();
  }

  let typingTimer;
  form.addEventListener('input', (event) => {
    if (event.target.type === 'radio' || event.target.tagName === 'SELECT') return;
    clearTimeout(typingTimer);
    typingTimer = setTimeout(search, TYPING_PAUSE_MS);
  });
  form.addEventListener('change', () => {
    clearTimeout(typingTimer);
    search();
  });
  form.addEventListener('submit', (event) => event.preventDefault());

  const viewSwitch = choiceField({
    name: 'view',
    legend: 'Show as',
    value: 'list',
    options: [{ value: 'list', label: 'List', icon: 'list' }, { value: 'map', label: 'Map', icon: 'map' }],
  });
  viewSwitch.element.classList.add('view-switch');
  viewSwitch.element.addEventListener('change', () => {
    results.dataset.view = viewSwitch.getValue();
    map.refreshSize();
  });

  search();

  return {
    title: 'Find a route',
    element: h('div', { class: 'container page' },
      h('div', { class: 'page-header' },
        h('h1', {}, 'Find a route')),
      form,
      h('div', { class: 'directory__bar' }, summary, viewSwitch.element),
      results),
  };
}
