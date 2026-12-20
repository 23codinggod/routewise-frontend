import { ApiError } from '../api/client.js';
import { loadSavedRoutes, onSavedRoutesChange, setSaved } from '../state/savedRoutes.js';
import { h } from './dom.js';
import { journeyName } from './format.js';
import { icon } from './icon.js';
import { showToast } from './toast.js';

export function saveButton(route, signal) {
  const name = journeyName(route);
  let isSaved = false;
  const button = h('button', { class: 'punch punch--button', type: 'button', onclick: toggle });

  function describe() {
    button.classList.toggle('punch--done', isSaved);
    button.setAttribute('aria-pressed', isSaved);
    button.setAttribute('aria-label', `Save ${name}`);
    button.title = isSaved ? 'Remove from saved routes' : 'Save this route';
    button.replaceChildren(icon(isSaved ? 'check' : 'bookmark'));
  }

  async function refresh() {
    try {
      const savedRoutes = await loadSavedRoutes();
      isSaved = savedRoutes.some((saved) => saved.id === route.id);
      describe();
    } catch (error) {
      // The ticket is still useful when only the saved list failed to load.
      if (!(error instanceof ApiError)) throw error;
    }
  }

  async function toggle() {
    button.disabled = true;
    try {
      await setSaved(route, !isSaved);
      showToast(isSaved ? `Saved ${name}.` : `Removed ${name} from your saved routes.`);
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
  onSavedRoutesChange(refresh, signal);
  return button;
}
