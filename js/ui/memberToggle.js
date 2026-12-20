import { ApiError } from '../api/client.js';
import { h } from './dom.js';
import { icon } from './icon.js';
import { showToast } from './toast.js';

// A button that adds something to one of the user's own lists, or takes it off again.
export function memberToggle({ list, item, className, label, text, titles, messages, signal }) {
  let isIncluded = false;
  const button = h('button', { class: className, type: 'button', 'aria-label': label, onclick: toggle });

  function describe() {
    button.classList.toggle('is-on', isIncluded);
    button.setAttribute('aria-pressed', isIncluded);
    button.title = isIncluded ? titles.remove : titles.add;
    button.replaceChildren(icon(isIncluded ? 'check' : 'bookmark'), text ?? '');
  }

  async function refresh() {
    try {
      isIncluded = (await list.load()).some(({ id }) => id === item.id);
      describe();
    } catch (error) {
      // The page is still useful when only the user's own list failed to load.
      if (!(error instanceof ApiError)) throw error;
    }
  }

  async function toggle() {
    button.disabled = true;
    try {
      await list.setIncluded(item, !isIncluded);
      showToast(isIncluded ? messages.added : messages.removed);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      showToast(error.message);
    }
    button.disabled = false;
    // Disabling a button drops keyboard focus, so it has to be given back.
    button.focus();
  }

  describe();
  refresh();
  list.onChange(refresh, signal);
  return button;
}
