import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const sprite = readFileSync('assets/icons.svg', 'utf8');
const STROKE = '<g fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">';

test('every icon carries its own stroke settings', () => {
  const symbols = sprite.match(/<symbol[\s\S]*?<\/symbol>/g);
  expect(symbols.length).toBeGreaterThan(20);
  for (const symbol of symbols) expect(symbol).toContain(STROKE);
});

test('the icon file has no style block, because WebKit ignores it', () => {
  expect(sprite).not.toContain('<style');
});
