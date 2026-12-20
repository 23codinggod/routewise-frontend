import { API_BASE_URL } from '../config.js';
import { loginAddress, navigate } from '../router.js';
import { endSession, getToken } from '../state/session.js';

// Render's free server sleeps when nobody uses it and needs about a minute to start.
const SLOW_AFTER_MS = 4_000;
const GIVE_UP_AFTER_MS = 90_000;

let slowRequests = 0;
let reportWaiting = () => {};

export class ApiError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export function onServerWaiting(listener) {
  reportWaiting = listener;
}

function changeSlowRequests(amount) {
  slowRequests += amount;
  reportWaiting(slowRequests > 0);
}

async function send(method, path, body, token) {
  let isSlow = false;
  const slowTimer = setTimeout(() => {
    isSlow = true;
    changeSlowRequests(1);
  }, SLOW_AFTER_MS);

  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers['Content-Type'] = 'application/json';

  try {
    const response = await fetch(API_BASE_URL + path, {
      method,
      headers,
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(GIVE_UP_AFTER_MS),
    });
    return { response, data: response.status === 204 ? null : await response.json() };
  } catch {
    throw new ApiError(0, 'We could not reach the RouteWise server. Check your connection, then try again.');
  } finally {
    clearTimeout(slowTimer);
    if (isSlow) changeSlowRequests(-1);
  }
}

export async function request(method, path, body) {
  const token = getToken();
  const { response, data } = await send(method, path, body, token);
  if (response.ok) return data;

  // Without a token, a 401 only means a wrong password, and the login form shows that itself.
  if (response.status === 401 && token) {
    endSession();
    navigate(loginAddress(location.hash, 'expired'), { replace: true });
  }
  throw new ApiError(response.status, data.error.message, data.error.fields);
}
