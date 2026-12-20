import { createCommuter, expect, test } from './helpers.js';

const cards = (page) => page.getByRole('main').getByRole('article');

test('the guide can be filtered and searched, and the address can be shared', async ({ page }) => {
  await page.goto('#/guide');
  await expect(cards(page)).toHaveCount(12);
  for (const topic of ['Boarding safety', 'Keeping belongings secure', 'Fares and change', 'First-time riders']) {
    await expect(page.getByRole('heading', { level: 2, name: topic })).toBeVisible();
  }

  await page.getByRole('radio', { name: 'Keeping belongings secure' }).check();
  await expect(cards(page)).toHaveCount(3);
  await page.getByLabel('Search the guide').fill('WINDOW');
  await expect(cards(page)).toHaveCount(1);
  await expect(page.getByText('1 entry')).toBeVisible();
  await expect(page).toHaveURL(/#\/guide\?category=belongings&search=WINDOW$/);

  await page.reload();
  await expect(page.getByLabel('Search the guide')).toHaveValue('WINDOW');
  await expect(page.getByRole('radio', { name: 'Keeping belongings secure' })).toBeChecked();
  await expect(cards(page)).toHaveCount(1);
});

test('an entry opens on its own page and leads back to the same search', async ({ page }) => {
  const title = 'Take care with your phone at the window';
  await page.goto('#/guide?search=window');
  await cards(page).getByRole('link', { name: title }).click();
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await expect(page.getByText('If you sit by the window, hold the phone low')).toBeVisible();
  await expect(page).toHaveTitle(`${title} | RouteWise`);
  await page.getByRole('main').getByRole('link', { name: 'Safety guide' }).click();
  await expect(page.getByLabel('Search the guide')).toHaveValue('window');
});

test('a search without matches offers the whole guide, and a missing entry says so', async ({ page }) => {
  await page.goto('#/guide?search=helicopter');
  await expect(page.getByRole('heading', { name: 'Nothing in the guide matches' })).toBeVisible();
  await page.getByRole('button', { name: 'Show the whole guide' }).click();
  await expect(cards(page)).toHaveCount(12);
  await page.goto('#/guide/999');
  await expect(page.getByRole('heading', { name: 'We could not find this entry' })).toBeVisible();
});

test('a commuter can bookmark entries and remove them', async ({ page }) => {
  await createCommuter(page);
  await page.goto('#/bookmarks');
  await expect(page.getByRole('heading', { name: 'No bookmarks yet' })).toBeVisible();
  await page.getByRole('link', { name: 'Read the guide' }).click();

  const onCard = page.getByRole('button', { name: 'Bookmark: Carry coins and small notes' });
  await onCard.click();
  await expect(page.getByText('Bookmarked.')).toBeVisible();
  await expect(onCard).toHaveAttribute('aria-pressed', 'true');

  await cards(page).getByRole('link', { name: 'Sharing a full car' }).click();
  const onPage = page.getByRole('button', { name: 'Bookmark: Sharing a full car' });
  await onPage.click();
  await expect(onPage).toHaveAttribute('aria-pressed', 'true');

  await page.goto('#/bookmarks');
  await page.reload();
  await expect(cards(page)).toHaveCount(2);
  await onCard.click();
  await expect(onCard).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(cards(page)).toHaveCount(1);
  await expect(cards(page)).toContainText('Sharing a full car');
});

test('a bookmark that could not be saved is not shown as saved', async ({ page }) => {
  await createCommuter(page);
  await page.route('http://localhost:3000/api/me/bookmarks/*', (route) => route.abort());
  await page.goto('#/guide/1');
  const button = page.getByRole('button', { name: /^Bookmark:/ });
  await button.click();
  await expect(page.getByText('We could not reach the RouteWise server.')).toBeVisible();
  await expect(button).toHaveAttribute('aria-pressed', 'false');
});

test('a visitor can read everything and is asked to log in to bookmark', async ({ page }) => {
  await page.goto('#/guide/1');
  await page.getByRole('link', { name: 'Log in to bookmark' }).click();
  await expect(page).toHaveURL(/#\/login\?next=%23%2Fguide%2F1$/);
  await page.goto('#/bookmarks');
  await expect(page.getByText('Log in to open that page.')).toBeVisible();
});

test('the guide can be tried again after an error', async ({ page }) => {
  let isDown = true;
  await page.route('http://localhost:3000/api/guide/*', (route) => (isDown ? route.abort() : route.continue()));
  await page.goto('#/guide');
  await expect(page.getByRole('heading', { name: 'This did not load' })).toBeVisible();
  isDown = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(cards(page)).toHaveCount(12);
});

test('the guide shows the waking message while the server starts', async ({ page }) => {
  await page.route('http://localhost:3000/api/guide/*', async (route) => {
    await new Promise((resolve) => { setTimeout(resolve, 6_000); });
    await route.continue();
  });
  await page.goto('#/guide');
  await expect(page.getByText('Waking the server.')).toBeVisible();
  await expect(cards(page)).toHaveCount(12);
  await expect(page.getByText('Waking the server.')).toBeHidden();
});
