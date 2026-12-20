import { contributeRoute } from '../api/routes.js';
import { h } from '../ui/dom.js';
import { createForm } from '../ui/form.js';
import { areaField, choiceField, textAreaField, textField } from '../ui/formField.js';
import { MODES } from '../ui/format.js';
import { photoSlot } from '../ui/photoSlot.js';
import { contributionTicket } from '../ui/ticket.js';
import { routeRules } from '../validation/rules.js';

function routeForm(onAdded) {
  return createForm({
    fields: [
      areaField({ name: 'origin', label: 'From', hint: 'The station or stop where the car loads.' }),
      areaField({ name: 'destination', label: 'To' }),
      choiceField({
        name: 'mode',
        legend: 'Type of car',
        options: MODES.map((mode) => ({ ...mode, icon: mode.value })),
      }),
      textField({
        name: 'fareGhs', label: 'Usual fare', prefix: 'GH₵', type: 'number', inputmode: 'decimal', min: 0, step: 'any',
      }),
      textField({
        name: 'travelMinutes', label: 'Usual travel time in minutes', type: 'number', inputmode: 'numeric', min: 1,
      }),
      textAreaField({
        name: 'peakNote',
        label: 'What happens at peak hours?',
        hint: 'Say where it slows down and at what time.',
        maxlength: 500,
      }),
    ],
    rules: routeRules,
    submitLabel: 'Send for review',
    busyLabel: 'Sending',
    async onSubmit(values) {
      onAdded(await contributeRoute({
        ...values, fareGhs: Number(values.fareGhs), travelMinutes: Number(values.travelMinutes),
      }));
    },
  });
}

export function render() {
  const content = h('div', { class: 'contribute__form' });

  function showForm() {
    content.replaceChildren(routeForm(showAdded));
  }

  function showAdded(route) {
    const heading = h('h2', { tabindex: '-1' }, 'Sent for review');
    content.replaceChildren(h('div', { class: 'contribute__done' },
      heading,
      h('p', { class: 'lead' }, 'An admin checks every route before other commuters can see it.'),
      contributionTicket(route, { heading: 'h3' }),
      h('div', { class: 'button-row' },
        h('a', { class: 'button button--primary', href: '#/contributions' }, 'See my contributions'),
        h('button', { class: 'button', type: 'button', onclick: showForm }, 'Add another route'))));
    heading.focus();
    window.scrollTo(0, 0);
  }

  showForm();

  return {
    title: 'Add a route',
    element: h('div', { class: 'container page' },
      h('div', { class: 'page-header' },
        h('h1', {}, 'Add a route'),
        h('p', { class: 'lead' }, 'Tell other commuters what you pay and how long it takes.')),
      h('div', { class: 'contribute' },
        content,
        photoSlot({
          name: 'boarding', alt: 'Passengers boarding a tro-tro', className: 'contribute__photo',
        }))),
  };
}
