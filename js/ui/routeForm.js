import { routeRules } from '../validation/rules.js';
import { createForm } from './form.js';
import { areaField, choiceField, textAreaField, textField } from './formField.js';
import { MODES } from './format.js';

// Used to add a route and, with an existing route, to edit it.
export function routeForm({ route, submitLabel, busyLabel, onSubmit, onCancel }) {
  return createForm({
    fields: [
      areaField({
        name: 'origin', label: 'From', hint: 'The station or stop where the car loads.', value: route?.origin.name,
      }),
      areaField({ name: 'destination', label: 'To', value: route?.destination.name }),
      choiceField({
        name: 'mode',
        legend: 'Type of car',
        options: MODES.map((mode) => ({ ...mode, icon: mode.value })),
        value: route?.mode,
      }),
      textField({
        name: 'fareGhs', label: 'Usual fare', prefix: 'GH₵', type: 'number', inputmode: 'decimal', min: 0, step: 'any',
        value: route?.fareGhs,
      }),
      textField({
        name: 'travelMinutes', label: 'Usual travel time in minutes', type: 'number', inputmode: 'numeric', min: 1,
        value: route?.travelMinutes,
      }),
      textAreaField({
        name: 'peakNote',
        label: 'What happens at peak hours?',
        hint: 'Say where it slows down and at what time.',
        maxlength: 500,
        value: route?.peakNote,
      }),
    ],
    rules: routeRules,
    submitLabel,
    busyLabel,
    onCancel,
    onSubmit: (values) => onSubmit({
      ...values, fareGhs: Number(values.fareGhs), travelMinutes: Number(values.travelMinutes),
    }),
  });
}
