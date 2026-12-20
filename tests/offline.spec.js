import { expect, test } from './helpers.js';

test.use({ serviceWorkers: 'allow' });
// Storing every file can take a while on a busy computer.
test.slow();

async function waitUntilStored(page) {
  await expect.poll(() => page.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration();
    const guide = await caches.open('routewise-guide');
    return registration?.active ? (await guide.keys()).length : 0;
  }), { timeout: 30_000 }).toBe(2);
}

test('the guide can be read offline after one visit to the site', async ({ page, context }) => {
  await page.goto('');
  await waitUntilStored(page);

  await context.setOffline(true);
  await page.goto('#/guide');
  await expect(page.getByRole('article')).toHaveCount(12);
  await page.reload();
  await expect(page.getByRole('article')).toHaveCount(12);
  await page.getByLabel('Search the guide').fill('station master');
  await expect(page.getByRole('article')).toHaveCount(2);
  await page.getByRole('link', { name: 'How a trotro station works' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'How a trotro station works' })).toBeVisible();

  await page.goto('#/delays');
  await expect(page.getByText('We could not reach the RouteWise server.')).toBeVisible();
});

test('only site files and the public guide are stored', async ({ page }) => {
  await page.goto('');
  await waitUntilStored(page);
  await page.goto('#/routes/1');
  await page.waitForLoadState('networkidle');
  const stored = await page.evaluate(async () => {
    const names = await caches.keys();
    const requests = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()));
    return requests.flat().map(({ url }) => url);
  });
  const { origin } = new URL(page.url());
  expect(stored.filter((url) => !url.startsWith(origin)).map((url) => new URL(url).pathname).sort())
    .toEqual(['/api/guide/categories', '/api/guide/entries']);
});

test('blocking the API does not block the offline script', async ({ page, context }) => {
  // The message this once caused: "An unknown error occurred when fetching the script."
  const scriptErrors = [];
  page.on('console', (message) => {
    if (message.type() === 'error' && message.text().includes('script')) scriptErrors.push(message.text());
  });
  await context.route(/localhost(:|%3A)3000/, (route) => route.abort());
  await page.goto('');
  await expect.poll(() => page.evaluate(async () =>
    (await navigator.serviceWorker.getRegistration())?.active?.state), { timeout: 30_000 }).toBe('activated');
  expect(scriptErrors).toEqual([]);
});
