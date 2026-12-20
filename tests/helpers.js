import AxeBuilder from '@axe-core/playwright';
import { test as base, expect } from '@playwright/test';

export { expect };

export const API = 'http://localhost:3000/api';
const DEMO_LOGIN = { email: 'testuser@example.com', password: 'password123' };
const ADMIN_LOGIN = { email: 'admin@example.com', password: 'admin12345' };

const EMPTY_TILE = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

const randomByte = () => Math.floor(Math.random() * 254) + 1;

export const test = base.extend({
  realMap: [false, { option: true }],

  page: async ({ page, realMap }, use) => {
    // The API limits requests per address, so every test pretends to be a different visitor.
    const address = `10.${randomByte()}.${randomByte()}.${randomByte()}`;
    await page.setExtraHTTPHeaders({ 'X-Forwarded-For': `${address}, 172.16.0.1, 172.16.0.2` });

    // OpenStreetMap asks for its free tiles not to be used by automated tests.
    if (!realMap) {
      await page.route('https://tile.openstreetmap.org/**', (route) =>
        route.fulfill({ contentType: 'image/png', body: EMPTY_TILE }));
    }

    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await use(page);
    expect(errors, 'JavaScript errors on the page').toEqual([]);
  },
});

export async function logInAs(page, account = DEMO_LOGIN) {
  const response = await page.request.post(`${API}/auth/login`, { data: account });
  const { token, user } = await response.json();
  await page.addInitScript((session) => {
    // Only once per tab, so a test can also check what happens after logging out.
    if (sessionStorage.getItem('test-login')) return;
    sessionStorage.setItem('test-login', 'done');
    localStorage.setItem('routewise-session', session);
  }, JSON.stringify({ token, user }));
  return token;
}

export function logInAsAdmin(page) {
  return logInAs(page, ADMIN_LOGIN);
}

export async function createCommuter(page) {
  const account = { email: `test-${crypto.randomUUID()}@example.com`, password: 'long-enough' };
  const response = await page.request.post(`${API}/auth/register`, {
    data: { ...account, fullName: 'Ama Mensah', homeArea: 'Madina' },
  });
  expect(response.status()).toBe(201);
  await logInAs(page, account);
  return account;
}

export async function expectNoSidewaysScroll(page) {
  const overflow = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, 'pixels of sideways scroll').toBeLessThanOrEqual(0);
}

export async function expectAccessible(page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    // Pins overlap where the real places do. The list beside the map offers the same routes.
    .exclude('.leaflet-marker-pane')
    .analyze();
  const summary = violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(' | ')}`);
  expect(summary).toEqual([]);
}
