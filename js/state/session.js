const STORAGE_KEY = 'routewise-session';

const changes = new EventTarget();
let session = readStoredSession();

function hasExpired(token) {
  const payload = token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/');
  return JSON.parse(atob(payload)).exp * 1000 <= Date.now();
}

function readStoredSession() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return stored && !hasExpired(stored.token) ? stored : null;
  } catch {
    return null;
  }
}

function setSession(next) {
  session = next;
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

export function onSessionChange(listener) {
  changes.addEventListener('change', listener);
}

// Keeps other open tabs in step when someone logs in or out in this one.
window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY) return;
  session = readStoredSession();
  changes.dispatchEvent(new Event('change'));
});
