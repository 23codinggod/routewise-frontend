import { h } from './dom.js';
import { choiceField } from './formField.js';
import { loadInto } from './loadInto.js';

const ITEMS_PER_STEP = 10;
// Long enough to see the decision on the item before it leaves the list.
const SHOW_DECISION_MS = 700;

// A list that an admin filters and works through. After a decision, an item that no longer fits
// the filter leaves the list.
export function reviewList({ path, filter, query, load, fits, countLabel, showItem, skeleton, showEmpty, signal }) {
  const defaultValue = filter.options[0].value;
  const asked = query.get(filter.name);
  const choice = choiceField({
    ...filter, value: filter.options.some(({ value }) => value === asked) ? asked : defaultValue,
  });
  const summary = h('p', { class: 'review__summary tabular', role: 'status' });
  const results = h('div', { class: 'review__results' });
  const list = h('ul', { class: 'review__items' });
  const moreButton = h('button', { class: 'button button--wide', type: 'button', onclick: showMore });
  const elements = new Map();
  let items = [];
  let shownCount = ITEMS_PER_STEP;
  let latestLoad = 0;

  function createElement(item) {
    const actions = { replaceWith: (next) => replaceItem(item, next), remove: () => removeItem(item) };
    return h('li', { class: 'review-item', tabindex: '-1' }, showItem(item, actions));
  }

  // Elements already on the page stay there, so a form that is open in one of them survives.
  function updateList() {
    for (const item of items.slice(0, shownCount)) {
      if (elements.has(item.id)) continue;
      elements.set(item.id, createElement(item));
      list.append(elements.get(item.id));
    }
    const left = items.length - shownCount;
    moreButton.hidden = left <= 0;
    moreButton.textContent = `Show ${Math.min(left, ITEMS_PER_STEP)} more`;
    summary.textContent = countLabel(items.length);
  }

  function showMore() {
    const firstNew = items[shownCount];
    shownCount += ITEMS_PER_STEP;
    updateList();
    elements.get(firstNew.id).focus();
  }

  function swapElement(item, next) {
    const element = createElement(next);
    elements.get(item.id).replaceWith(element);
    elements.set(item.id, element);
    return element;
  }

  function replaceItem(item, next) {
    const element = swapElement(item, next);
    if (fits(next, choice.getValue())) {
      items = items.map((other) => (other.id === item.id ? next : other));
      element.focus();
      return;
    }
    element.inert = true;
    setTimeout(() => {
      // The admin may have chosen another filter in the meantime.
      if (elements.get(item.id) === element) removeItem(item);
    }, SHOW_DECISION_MS);
  }

  function removeItem(item) {
    const index = items.findIndex(({ id }) => id === item.id);
    items = items.filter(({ id }) => id !== item.id);
    elements.get(item.id).remove();
    elements.delete(item.id);
    updateList();
    if (items.length === 0) {
      results.replaceChildren(showEmpty(choice.getValue()));
      choice.element.querySelector('input:checked').focus();
    } else {
      elements.get(items[Math.min(index, items.length - 1)].id).focus();
    }
  }

  function start() {
    latestLoad += 1;
    const thisLoad = latestLoad;
    const value = choice.getValue();
    history.replaceState(null, '', value === defaultValue ? path : `${path}?${filter.name}=${value}`);
    elements.clear();
    list.replaceChildren();
    shownCount = ITEMS_PER_STEP;
    summary.textContent = '';
    loadInto(results, {
      load: () => load(value),
      skeleton,
      show(loaded) {
        items = loaded;
        updateList();
        return items.length > 0 ? [list, moreButton] : [showEmpty(value)];
      },
      // A slow answer for an earlier choice must not replace a newer one.
      signal: { get aborted() { return signal.aborted || thisLoad !== latestLoad; } },
    });
  }

  choice.element.addEventListener('change', start);
  start();
  return h('div', {}, choice.element, summary, results);
}
