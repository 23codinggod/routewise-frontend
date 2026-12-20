import { getUser, onSessionChange } from './session.js';

// A list that belongs to the logged-in user: saved routes, or bookmarked guide entries.
export function createMemberList({ fetchItems, add, remove }) {
  const changes = new EventTarget();
  let items = null;
  let currentUserId = getUser()?.id;

  // Loaded once per login and shared, so twenty tickets do not send twenty requests.
  function load() {
    if (!getUser()) return Promise.resolve([]);
    items ??= fetchItems();
    items.catch(() => { items = null; });
    return items;
  }

  async function setIncluded(item, shouldInclude) {
    if (shouldInclude) await add(item.id);
    else await remove(item.id);

    const others = (await load()).filter(({ id }) => id !== item.id);
    items = Promise.resolve(shouldInclude ? [item, ...others] : others);
    changes.dispatchEvent(new Event('change'));
  }

  onSessionChange(() => {
    // Editing the profile also changes the session, but the list is still the same person's.
    if (getUser()?.id === currentUserId) return;
    currentUserId = getUser()?.id;
    items = null;
  });

  return {
    load,
    setIncluded,
    forget() { items = null; },
    onChange: (listener, signal) => changes.addEventListener('change', listener, { signal }),
  };
}
