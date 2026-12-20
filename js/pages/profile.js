import { getProfile, updateProfile } from '../api/me.js';
import { updateUser } from '../state/session.js';
import { h } from '../ui/dom.js';
import { createForm } from '../ui/form.js';
import { areaField, textField } from '../ui/formField.js';
import { loadInto } from '../ui/loadInto.js';
import { showToast } from '../ui/toast.js';
import { profileRules } from '../validation/rules.js';

function detail(label, value) {
  return h('div', { class: 'details__row' }, h('dt', {}, label), h('dd', {}, value ?? 'Not set'));
}

function editForm(user, { onSaved, onCancel }) {
  const form = createForm({
    fields: [
      textField({ name: 'fullName', label: 'Your name', autocomplete: 'name', value: user.fullName }),
      areaField({ name: 'homeArea', label: 'Home area', optional: true, value: user.homeArea }),
      areaField({ name: 'workArea', label: 'Work or campus area', optional: true, value: user.workArea }),
    ],
    rules: profileRules,
    submitLabel: 'Save changes',
    busyLabel: 'Saving',
    async onSubmit({ fullName, homeArea, workArea }) {
      // null tells the API to clear a place that was set before.
      onSaved(await updateProfile({
        fullName, homeArea: homeArea.trim() || null, workArea: workArea.trim() || null,
      }));
    },
  });
  form.lastElementChild.classList.add('button-row');
  form.lastElementChild.append(
    h('button', { class: 'button button--large', type: 'button', onclick: onCancel }, 'Cancel'));
  return form;
}

export function render({ signal }) {
  const content = h('div', { class: 'profile' });

  function showDetails(user) {
    const editButton = h('button', { class: 'button button--primary', type: 'button', onclick: edit }, 'Edit profile');

    function edit() {
      const form = editForm(user, {
        onSaved(updatedUser) {
          updateUser(updatedUser);
          content.replaceChildren(...showDetails(updatedUser));
          showToast('Changes saved.');
        },
        onCancel: () => content.replaceChildren(...showDetails(user)),
      });
      content.replaceChildren(form);
      form.querySelector('input').focus();
    }

    return [
      h('dl', { class: 'details' },
        detail('Name', user.fullName),
        detail('Email', user.email),
        detail('Home area', user.homeArea),
        detail('Work or campus area', user.workArea)),
      editButton,
    ];
  }

  loadInto(content, {
    load: getProfile,
    skeleton: () => [h('div', { class: 'skeleton skeleton--details', 'aria-hidden': 'true' })],
    show: showDetails,
    signal,
  });

  return {
    title: 'Profile',
    element: h('div', { class: 'container page' },
      h('div', { class: 'page-header' },
        h('h1', {}, 'Your profile'),
        h('p', { class: 'lead' }, 'Set where you start and where you go most days.')),
      content),
  };
}
