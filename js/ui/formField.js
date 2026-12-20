import { getAreas } from '../api/routes.js';
import { ApiError } from '../api/client.js';
import { h } from './dom.js';
import { icon } from './icon.js';

let fieldCount = 0;

// An admin can have the same form open twice on one page, so a name alone is not a safe id.
function uniqueId(name) {
  fieldCount += 1;
  return `${name}-${fieldCount}`;
}

function wrapField({ name, label, hint, optional }, input, controlContents, controlClass = '') {
  const hintId = hint && `${input.id}-hint`;
  const errorId = `${input.id}-error`;
  const error = h('p', { class: 'field__error', id: errorId });

  input.setAttribute('aria-describedby', [hintId, errorId].filter(Boolean).join(' '));

  return {
    name,
    input,
    element: h('div', { class: 'field' },
      h('label', { class: 'field__label', for: input.id },
        label, optional && h('span', { class: 'field__optional' }, ' (optional)')),
      hint && h('p', { class: 'field__hint', id: hintId }, hint),
      h('div', { class: `field__control ${controlClass}` }, controlContents),
      error),
    getValue: () => input.value,
    setError(message = '') {
      error.textContent = message;
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    },
  };
}

export function textField({ name, label, hint, optional, prefix, ...attributes }) {
  const input = h('input', { class: 'input', id: uniqueId(name), name, type: 'text', ...attributes });
  return wrapField({ name, label, hint, optional }, input,
    [prefix && h('span', { class: 'field__prefix', 'aria-hidden': 'true' }, prefix), input]);
}

export function textAreaField({ name, label, hint, optional, value, ...attributes }) {
  const input = h('textarea', { class: 'input', id: uniqueId(name), name, ...attributes }, value);
  return wrapField({ name, label, hint, optional }, input, [input]);
}

export function passwordField({ name, label, hint, autocomplete }) {
  const input = h('input', { class: 'input', id: uniqueId(name), name, type: 'password', autocomplete });
  const reveal = h('button', {
    class: 'icon-button field__reveal', type: 'button', 'aria-label': 'Show password', onclick: toggle,
  }, icon('eye'));

  function toggle() {
    const willShow = input.type === 'password';
    input.type = willShow ? 'text' : 'password';
    reveal.setAttribute('aria-label', willShow ? 'Hide password' : 'Show password');
    reveal.replaceChildren(icon(willShow ? 'eye-off' : 'eye'));
  }

  return wrapField({ name, label, hint }, input, [input, reveal], 'field__control--password');
}

export function selectField({ name, label, options, value }) {
  const input = h('select', { class: 'input', id: uniqueId(name), name }, options.map((option) =>
    h('option', { value: option.value, selected: option.value === value }, option.label)));
  return wrapField({ name, label }, input, [input, icon('chevron-down')], 'field__control--select');
}

// Suggests places the API already knows, but still accepts a new one.
export function areaField({ name, ...options }) {
  const suggestions = h('datalist', { id: uniqueId(`${name}-places`) });
  const field = textField({ name, list: suggestions.id, autocomplete: 'off', ...options });
  field.element.append(suggestions);

  getAreas().then(
    (areas) => suggestions.append(...areas.map((area) => h('option', { value: area.name }))),
    (error) => {
      // The field still works without suggestions.
      if (!(error instanceof ApiError)) throw error;
    },
  );
  return field;
}

export function choiceField({ name, legend, options, value }) {
  const errorId = uniqueId(`${name}-error`);
  const error = h('p', { class: 'field__error', id: errorId });
  const inputs = options.map((option) =>
    h('input', {
      type: 'radio', name, value: option.value, checked: option.value === value, 'aria-describedby': errorId,
    }));

  return {
    name,
    input: inputs[0],
    element: h('fieldset', { class: 'choices' },
      h('legend', {}, legend),
      h('div', { class: 'choices__row' }, options.map((option, index) =>
        h('label', { class: 'choice' }, inputs[index],
          h('span', {}, option.icon && icon(option.icon), option.label)))),
      error),
    getValue: () => inputs.find((input) => input.checked)?.value ?? '',
    setError(message = '') {
      error.textContent = message;
    },
  };
}
