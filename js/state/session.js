const STORAGE_KEY = 'routewise-session';

const changes = new EventTarget();
let hasRunOut = false;
let session = readStoredSession();

function hasExpired(token) {
  const payload = token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/');
  return JSON.parse(atob(payload)).exp * 1000 <= Date.now();
}

function readStoredSession() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    hasRunOut = stored !== null && hasExpired(stored.token);
    return hasRunOut ? null : stored;
  } catch {
    return null;
  }
}

function setSession(next) {
  session = next;
  hasRunOut = false;
  try {
    if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // With storage blocked, the user stays logged in until the page is closed.
  }
  changes.dispatchEvent(new Event('change'));
}

export function startSession({ token, user }) {
  setSession({ token, user });
}

export function updateUser(user) {
  setSession({ ...session, user });
}

export function endSession() {
  setSession(null);
}

export function getToken() {
  return session?.token;
}

export function getUser() {
  return session?.user;
}

export function isAdmin() {
  return session?.user.role === 'admin';
}

// True when someone was logged in on this device, but the 7 days are over.
export function hasSessionRunOut() {
  return hasRunOut;
}

export function onSessionChange(listener) {
  changes.addEventListener('change', listener);
}

// Keeps other open tabs in step when someone logs in or out in this one.
window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY) return;
  session = readStoredSession();
  changes.dispatchEvent(new Event('change'));
});
