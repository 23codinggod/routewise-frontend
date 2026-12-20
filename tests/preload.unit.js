// Checks that index.html preloads exactly the files that the landing page needs.
import { readFileSync } from 'node:fs';
import { dirname, posix } from 'node:path';
import { expect, test } from '@playwright/test';

function importsOf(file, found = new Set()) {
  if (found.has(file)) return found;
  found.add(file);
  for (const [, path] of readFileSync(file, 'utf8').matchAll(/^(?:import|export)\b[^;]*?from '([^']+)';/gm)) {
    importsOf(posix.join(dirname(file), path), found);
  }
  return found;
}

test('index.html preloads every module of the first page', () => {
  const preloaded = [...readFileSync('index.html', 'utf8').matchAll(/rel="modulepreload" href="([^"]+)"/g)]
    .map(([, path]) => path);
  const needed = importsOf('js/pages/landing.js', importsOf('js/main.js'));
  needed.delete('js/main.js');
  expect(preloaded.sort()).toEqual([...needed].sort());
});
