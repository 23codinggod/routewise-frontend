// Checks that the offline copy has every stylesheet and script. A missing one would break it.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const worker = readFileSync('sw.js', 'utf8');

test('sw.js lists every stylesheet and script', () => {
  const listed = [...worker.matchAll(/^ {2}'((?:css|js)\/[^']+)',$/gm)].map(([, path]) => path);
  const real = ['css', 'js'].flatMap((folder) =>
    readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((item) => item.isFile())
      .map((item) => `${item.parentPath}/${item.name}`.replaceAll('\\', '/')));
  expect(listed.sort()).toEqual(real.sort());
});

test('the deploy workflow can find the version to replace', () => {
  expect(worker.match(/VERSION = 'local'/g)).toHaveLength(1);
});
