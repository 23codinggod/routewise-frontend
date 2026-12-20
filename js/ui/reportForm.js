import { reportDelay } from '../state/delays.js';
import { reportRules } from '../validation/rules.js';
import { createForm } from './form.js';
import { choiceField, textAreaField, textField } from './formField.js';
import { REPORT_TYPES } from './format.js';

export function reportForm(routeId, { onPosted, onCancel }) {
  const type = choiceField({ name: 'type', legend: 'What is happening?', options: REPORT_TYPES });
  const minutes = textField({
    name: 'delayMinutes',
    label: 'Extra minutes',
    hint: 'Your best guess is fine.',
    optional: true,
    type: 'number',
    inputmode: 'numeric',
    min: 0,
    max: 240,
  });
  const note = textAreaField({
    name: 'note',
    label: 'Note',
    hint: 'Where is it, and what do you see?',
    optional: true,
    maxlength: 280,
  });

  // A clear road has no delay, and the API refuses one.
  type.element.addEventListener('change', () => {
    minutes.element.hidden = type.getValue() === 'clear';
    if (minutes.element.hidden) {
      minutes.input.value = '';
      minutes.setError();
    }
  });

  return createForm({
    fields: [type, minutes, note],
    rules: reportRules,
    submitLabel: 'Post report',
    busyLabel: 'Posting',
    onCancel,
    async onSubmit(values) {
      onPosted(await reportDelay(routeId, { ...values, delayMinutes: Number(values.delayMinutes) }));
    },
  });
}
