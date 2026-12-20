import { ApiError } from '../api/client.js';
import { h } from './dom.js';
import { icon } from './icon.js';

// Asks before something is deleted. It stays open with the reason when the deletion fails.
export function confirmDialog({ title, text, confirmLabel, busyLabel, onConfirm, onDone, signal }) {
  const message = h('div', { role: 'alert' });
  // Focused first, so pressing Enter by accident deletes nothing.
  const cancelButton = h('button', {
    class: 'button', type: 'button', autofocus: true, onclick: () => dialog.close(),
  }, 'Cancel');
  const confirmButton = h('button', { class: 'button button--danger', type: 'button', onclick: confirm }, confirmLabel);
  const dialog = h('dialog', {
    class: 'confirm', 'aria-labelledby': 'confirm-title', 'aria-describedby': 'confirm-text',
  },
    h('h2', { id: 'confirm-title' }, title),
    h('p', { id: 'confirm-text' }, text),
    message,
    h('div', { class: 'button-row' }, cancelButton, confirmButton));

  function setBusy(isBusy) {
    cancelButton.disabled = isBusy;
    confirmButton.disabled = isBusy;
    confirmButton.textContent = isBusy ? busyLabel : confirmLabel;
  }

  async function confirm() {
    setBusy(true);
    message.replaceChildren();
    try {
      await onConfirm();
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      message.replaceChildren(h('p', { class: 'form-message' }, icon('alert'), error.message));
      setBusy(false);
      cancelButton.focus();
      return;
    }
    // Closed first: nothing behind an open dialog can take the focus.
    dialog.close();
    onDone();
  }

  // Escape must not hide the answer while the deletion is on its way.
  dialog.addEventListener('cancel', (event) => {
    if (confirmButton.disabled) event.preventDefault();
  });
  dialog.addEventListener('close', () => dialog.remove());
  signal.addEventListener('abort', () => dialog.close());
  document.body.append(dialog);
  dialog.showModal();
}
