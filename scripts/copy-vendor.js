import { copyFile, mkdir } from 'node:fs/promises';

const FONT = 'node_modules/@fontsource-variable/inter-tight';
const LEAFLET = 'node_modules/leaflet';

const FILES = {
  // latin-ext is needed on every page, because the cedi sign is only in that file.
  [`${FONT}/files/inter-tight-latin-wght-normal.woff2`]: 'assets/fonts/inter-tight-latin.woff2',
  [`${FONT}/files/inter-tight-latin-ext-wght-normal.woff2`]: 'assets/fonts/inter-tight-latin-ext.woff2',
  [`${FONT}/LICENSE`]: 'assets/fonts/OFL.txt',
  [`${LEAFLET}/dist/leaflet.js`]: 'assets/vendor/leaflet/leaflet.js',
  [`${LEAFLET}/dist/leaflet.css`]: 'assets/vendor/leaflet/leaflet.css',
  [`${LEAFLET}/LICENSE`]: 'assets/vendor/leaflet/LICENSE',
};

await mkdir('assets/fonts', { recursive: true });
await mkdir('assets/vendor/leaflet', { recursive: true });
for (const [from, to] of Object.entries(FILES)) await copyFile(from, to);
