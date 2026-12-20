import { register } from '../api/auth.js';
import { navigate } from '../router.js';
import { startSession } from '../state/session.js';
import { h } from '../ui/dom.js';
import { createForm } from '../ui/form.js';
import { areaField, passwordField, textField } from '../ui/formField.js';
import { showToast } from '../ui/toast.js';
import { registerRules } from '../validation/rules.js';
import { accountLayout, returnAddress } from './accountLayout.js';

export function render({ query }) {
  const form = createForm({
    fields: [
      textField({ name: 'fullName', label: 'Your name', autocomplete: 'name' }),
      textField({ name: 'email', label: 'Email', type: 'email', autocomplete: 'username', inputmode: 'email' }),
      passwordField({
        name: 'password', label: 'Password', hint: 'At least 8 characters.', autocomplete: 'new-password',
      }),
      areaField({ name: 'homeArea', label: 'Home area', optional: true }),
      areaField({ name: 'workArea', label: 'Work or campus area', optional: true }),
    ],
    rules: registerRules,
    submitLabel: 'Create account',
    busyLabel: 'Creating account',
    async onSubmit({ homeArea, workArea, ...details }) {
      const session = await register({
        ...details,
        // The API treats an empty place name as a mistake, so a blank one is left out.
        homeArea: homeArea.trim() || undefined,
        workArea: workArea.trim() || undefined,
      });
      startSession(session);
      navigate(returnAddress(query));
      showToast('Account created. You are logged in.');
    },
  });

  return {
    title: 'Create account',
    element: accountLayout({
      heading: 'Create an account',
      intro: h('p', { class: 'lead' }, 'Save the routes you take and add the ones we are missing.'),
      form,
      footer: ['Already have one? ', h('a', { class: 'text-link', href: `#/login?${query}` }, 'Log in')],
    }),
  };
}
