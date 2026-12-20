import { getSavedRoutes, saveRoute, unsaveRoute } from '../api/me.js';
import { getUser, onSessionChange } from './session.js';

const changes = new EventTarget();
let savedRoutes = null;

// Loaded once per login and shared, so twenty tickets do not send twenty requests.
export function loadSavedRoutes() {
  if (!getUser()) return Promise.resolve([]);
  savedRoutes ??= getSavedRoutes();
  savedRoutes.catch(() => { savedRoutes = null; });
  return savedRoutes;
}

export async function setSaved(route, shouldSave) {
  if (shouldSave) await saveRoute(route.id);
  else await unsaveRoute(route.id);

  const others = (await loadSavedRoutes()).filter((saved) => saved.id !== route.id);
  savedRoutes = Promise.resolve(shouldSave ? [route, ...others] : others);
  changes.dispatchEvent(new Event('change'));
}

export function onSavedRoutesChange(listener, signal) {
  changes.addEventListener('change', listener, { signal });
}

let currentUserId = getUser()?.id;
onSessionChange(() => {
  // Editing the profile also changes the session, but the saved routes are still the same person's.
  if (getUser()?.id === currentUserId) return;
  currentUserId = getUser()?.id;
  savedRoutes = null;
});
