import { navigate } from '../router.js';
import { h } from '../ui/dom.js';
import { areaField } from '../ui/formField.js';
import { icon } from '../ui/icon.js';

export function journeySearch() {
  const origin = areaField({ name: 'origin', label: 'From', placeholder: 'Circle' });
  const destination = areaField({ name: 'destination', label: 'To', placeholder: 'Madina' });

  function search(event) {
    event.preventDefault();
    const places = [origin, destination].map((field) => [field.name, field.getValue().trim()]);
    const query = new URLSearchParams(places.filter(([, place]) => place));
    navigate(query.size > 0 ? `#/routes?${query}` : '#/routes');
  }

  return h('section', { class: 'container' },
    h('div', { class: 'closing' },
      h('h2', {}, 'Where are you going?'),
      h('form', { class: 'closing__form', role: 'search', 'aria-label': 'Journey', onsubmit: search },
        origin.element,
        destination.element,
        h('button', { class: 'button button--primary button--large', type: 'submit' }, icon('search'), 'Find a route'))));
}
