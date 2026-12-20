import { ApiError } from '../api/client.js';
import { h } from './dom.js';
import { icon } from './icon.js';

// rules maps a field name to a function that returns an error message, or undefined when valid.
export function createForm({ fields, rules, submitLabel, busyLabel, onSubmit, onCancel }) {
  const message = h('div', { role: 'alert' });
  const submitButton = h('button', { class: 'button button--primary button--large', type: 'submit' }, submitLabel);
  const form = h('form', { class: 'form', novalidate: true },
    message, fields.map((field) => field.element), h('div', { class: 'button-row' }, submitButton,
      onCancel && h('button', { class: 'button button--large', type: 'button', onclick: onCancel }, 'Cancel')));

  function checkField(field) {
    const error = rules[field.name](field.getValue());
    field.setError(error);
    return !error;
  }

  function showMessage(text) {
    message.replaceChildren(h('p', { class: 'form-message' }, icon('alert'), text));
  }

  function showServerError(error) {
    if (!(error instanceof ApiError)) throw error;
    const invalid = fields.filter((field) => error.fields[field.name]);
    for (const field of invalid) field.setError(error.fields[field.name][0]);
    if (invalid.length > 0) invalid[0].input.focus();
    else showMessage(error.message);
  }

  for (const field of fields) {
    field.element.addEventListener('change', () => checkField(field));
    // Once a field shows an error, it clears as soon as the value is right.
    field.element.addEventListener('input', () => {
      if (field.input.getAttribute('aria-invalid')) checkField(field);
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    message.replaceChildren();
    const invalid = fields.filter((field) => !checkField(field));
    if (invalid.length > 0) {
      invalid[0].input.focus();
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = busyLabel;
    try {
      await onSubmit(Object.fromEntries(fields.map((field) => [field.name, field.getValue()])));
    } catch (error) {
      showServerError(error);
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = submitLabel;
    }
  });

  return form;
}
