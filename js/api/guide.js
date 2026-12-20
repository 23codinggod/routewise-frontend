import { request } from './client.js';

let guide = null;

async function fetchGuide() {
  const [{ categories }, { entries }] = await Promise.all([
    request('GET', '/guide/categories'),
    request('GET', '/guide/entries'),
  ]);
  return { categories, entries };
}

// The whole guide is one small answer, so the pages filter it themselves. That also works offline.
export function getGuide() {
  guide ??= fetchGuide();
  guide.catch(() => { guide = null; });
  return guide;
}

export function forgetGuide() {
  guide = null;
}
