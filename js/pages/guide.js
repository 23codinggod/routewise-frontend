import { getGuide } from '../api/guide.js';
import { getUser } from '../state/session.js';
import { h } from '../ui/dom.js';
import { choiceField, textField } from '../ui/formField.js';
import { categoryIcon, guideCard } from '../ui/guideCard.js';
import { loadInto } from '../ui/loadInto.js';
import { statusPanel } from '../ui/statusPanel.js';

function matches(entry, category, search) {
  const text = `${entry.title} ${entry.body}`.toLowerCase();
  return (!category || entry.category.slug === category) && text.includes(search.toLowerCase());
}

function showGuide({ categories, entries }, query, signal) {
  const search = textField({
    name: 'search', label: 'Search the guide', type: 'search', placeholder: 'change, phone, queue',
    maxlength: 80, autocomplete: 'off', value: query.get('search'),
  });
  const category = choiceField({
    name: 'category',
    legend: 'Topic',
    value: categories.some(({ slug }) => slug === query.get('category')) ? query.get('category') : '',
    options: [{ value: '', label: 'All' }, ...categories.map(({ slug, name }) => ({ value: slug, label: name }))],
  });
  const summary = h('p', { class: 'guide__summary tabular', role: 'status' });
  const results = h('div', { class: 'guide__results' });

  function showMatches() {
    const filters = new URLSearchParams();
    if (category.getValue()) filters.set('category', category.getValue());
    if (search.getValue().trim()) filters.set('search', search.getValue().trim());
    const ending = filters.size > 0 ? `?${filters}` : '';
    history.replaceState(null, '', `#/guide${ending}`);

    const found = entries.filter((entry) => matches(entry, category.getValue(), search.getValue().trim()));
    summary.textContent = `${found.length} ${found.length === 1 ? 'entry' : 'entries'}`;
    if (found.length === 0) {
      results.replaceChildren(statusPanel({
        title: 'Nothing in the guide matches',
        text: 'Try a shorter word, or look through every topic.',
        action: h('button', { class: 'button button--primary', type: 'button', onclick: clearFilters }, 'Show the whole guide'),
      }));
      return;
    }

    results.replaceChildren(...categories.flatMap((topic) => {
      const entriesHere = found.filter((entry) => entry.category.slug === topic.slug);
      return entriesHere.length === 0 ? [] : [h('section', { class: 'guide-topic' },
        h('h2', {}, categoryIcon(topic), topic.name),
        h('div', { class: 'guide-topic__entries' }, entriesHere.map((entry) =>
          guideCard(entry, { address: `#/guide/${entry.id}${ending}`, heading: 'h3', signal }))))];
    }));
  }

  function clearFilters() {
    search.input.value = '';
    category.input.checked = true;
    showMatches();
    search.input.focus();
  }

  search.element.addEventListener('input', showMatches);
  category.element.addEventListener('change', showMatches);
  showMatches();

  return [
    h('form', {
      class: 'guide__filters', role: 'search', 'aria-label': 'Guide', onsubmit: (event) => event.preventDefault(),
    }, search.element, category.element),
    summary,
    results,
  ];
}

export function render({ query, signal }) {
  const content = h('div', {});
  loadInto(content, {
    load: getGuide,
    skeleton: () => [h('div', { class: 'skeleton skeleton--guide', 'aria-hidden': 'true' })],
    show: (guide) => showGuide(guide, query, signal),
    signal,
  });

  return {
    title: 'Safety guide',
    element: h('div', { class: 'container page' },
      h('div', { class: 'page-header' },
        h('h1', {}, 'Safety and etiquette guide'),
        h('p', { class: 'lead' }, 'Board safely, keep your things, get your change.'),
        getUser() && h('p', {}, h('a', { class: 'text-link', href: '#/bookmarks' }, 'My bookmarks'))),
      content),
  };
}
