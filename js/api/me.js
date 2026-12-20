import { request } from './client.js';

export async function getProfile() {
  return (await request('GET', '/me')).user;
}

export async function updateProfile(changes) {
  return (await request('PATCH', '/me', changes)).user;
}

export async function getSavedRoutes() {
  return (await request('GET', '/me/saved-routes')).routes;
}

export function saveRoute(routeId) {
  return request('PUT', `/me/saved-routes/${routeId}`);
}

export function unsaveRoute(routeId) {
  return request('DELETE', `/me/saved-routes/${routeId}`);
}

export async function getContributions() {
  return (await request('GET', '/me/routes')).routes;
}
