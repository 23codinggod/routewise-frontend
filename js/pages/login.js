import { logIn } from '../api/auth.js';
import { navigate } from '../router.js';
import { startSession } from '../state/session.js';
import { h } from '../ui/dom.js';
import { createForm } from '../ui/form.js';
import { passwordField, textField } from '../ui/formField.js';
import { icon } from '../ui/icon.js';
import { showToast } from '../ui/toast.js';
import { loginRules } from '../validation/rules.js';
import { accountLayout, returnAddress } from './accountLayout.js';

function reasonMessage(query) {
  if (query.get('reason') === 'expired') return 'Your session has ended. Log in again.';
  if (query.has('next')) return 'Log in to open that page.';
  return null;
}

export function render({ query }) {
  const message = reasonMessage(query);
  const form = createForm({
    fields: [
      textField({ name: 'email', label: 'Email', type: 'email', autocomplete: 'username', inputmode: 'email' }),
      passwordField({ name: 'password', label: 'Password', autocomplete: 'current-password' }),
    ],
    rules: loginRules,
    submitLabel: 'Log in',
    busyLabel: 'Logging in',
    async onSubmit({ email, password }) {
      const session = await logIn(email, password);
      startSession(session);
      navigate(returnAddress(query));
      showToast(`Welcome back, ${session.user.fullName.split(' ')[0]}.`);
    },
  });

  return {
    title: 'Log in',
    element: accountLayout({
      heading: 'Log in',
      intro: message
        ? h('p', { class: 'form-message form-message--notice' }, icon('alert'), message)
        : h('p', { class: 'lead' }, 'See your saved routes and add the ones we are missing.'),
      form,
      footer: ['New here? ', h('a', { class: 'text-link', href: `#/register?${query}` }, 'Create an account')],
    }),
  };
}
