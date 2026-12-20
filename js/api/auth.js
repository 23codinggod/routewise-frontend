import { request } from './client.js';

export function register(details) {
  return request('POST', '/auth/register', details);
}

export function logIn(email, password) {
  return request('POST', '/auth/login', { email, password });
}
