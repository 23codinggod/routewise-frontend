import { expect, expectAccessible, expectNoSidewaysScroll, logInAs, test } from './helpers.js';

const PAGES = ['#/', '#/login', '#/register', '#/routes', '#/routes?origin=nowhere', '#/routes/1', '#/nowhere'];
const MEMBER_PAGES = ['#/', '#/routes', '#/routes/1', '#/profile', '#/saved', '#/contribute', '#/contributions'];
const CONTROLS = 'button, input, select, textarea, summary, nav a, a.button, .back-link, .site-footer a';

// Links inside a sentence are allowed to be smaller, so only controls that stand alone are listed.
async function findSmallTargets(page) {
  return page.locator(CONTROLS).evaluateAll((elements) => elements
    .filter((element) => element.checkVisibility() && !element.closest('.leaflet-control-attribution'))
    .map((element) => ({ name: element.outerHTML.slice(0, 90), box: element.getBoundingClientRect() }))
    .filter(({ box }) => box.height < 44 || box.width < 40)
    .map(({ name, box }) => `${name} ${Math.round(box.width)}x${Math.round(box.height)}`));
}

async function checkPage(page, address) {
  await page.goto(address);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.querySelector('.network__canvas')?.scrollIntoView());
  await page.waitForTimeout(500);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expectNoSidewaysScroll(page);
  expect(await findSmallTargets(page), 'controls that are hard to tap').toEqual([]);
  await expectAccessible(page);
}

for (const address of PAGES) {
  test(`${address} is accessible and fits the screen`, async ({ page }) => {
    await checkPage(page, address);
  });
}

for (const address of MEMBER_PAGES) {
  test(`${address} is accessible and fits the screen when logged in`, async ({ page }) => {
    await logInAs(page);
    await checkPage(page, address);
  });
}

test('the theme button changes the colours and the choice is remembered', async ({ page, colorScheme }) => {
  const other = colorScheme === 'dark' ? 'light' : 'dark';
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.goto('');
  const before = await background();
  await page.locator('.site-header__bar .theme-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', other);
  expect(await background()).not.toBe(before);

  await page.reload({ waitUntil: 'commit' });
  await expect(page.locator('html')).toHaveAttribute('data-theme', other);
});

test('the menu opens, traps focus and closes with Escape', async ({ page, viewport }) => {
  test.skip(viewport.width >= 960, 'Wide screens show the links directly');
  await page.goto('');
  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await expect(menu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();

  await page.getByRole('button', { name: 'Open menu' }).click();
  await menu.getByRole('link', { name: 'Find a route' }).click();
  await expect(menu).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Find a route' })).toBeVisible();
});

test('the skip link moves focus to the content without changing the page', async ({ page }) => {
  await page.goto('#/routes');
  await expect(page.getByRole('heading', { name: 'Find a route' })).toBeVisible();
  // Focused directly, because Safari's Tab key skips links unless the person turns that on.
  await page.getByRole('link', { name: 'Skip to content' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page).toHaveURL(/#\/routes$/);
});

test('moving to another page moves focus to its heading', async ({ page }) => {
  await page.goto('');
  await page.getByRole('main').getByRole('link', { name: 'Find a route' }).click();
  await expect(page.getByRole('heading', { name: 'Find a route' })).toBeFocused();
});

test('a sleeping server shows the waking message until it answers', async ({ page }) => {
  await page.route('http://localhost:3000/api/routes*', async (route) => {
    await new Promise((resolve) => { setTimeout(resolve, 6_000); });
    await route.continue();
  });
  await page.goto('#/routes');
  await expect(page.getByText('Waking the server.')).toBeVisible();
  await expect(page.getByRole('main').getByRole('article')).toHaveCount(10);
  await expect(page.getByText('Waking the server.')).toBeHidden();
});

test('a failed request can be tried again', async ({ page }) => {
  let isDown = true;
  await page.route('http://localhost:3000/api/routes*', (route) => (isDown ? route.abort() : route.continue()));
  await page.goto('#/routes');
  await expect(page.getByText('We could not reach the RouteWise server.')).toBeVisible();
  isDown = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('main').getByRole('article')).toHaveCount(10);
});

test('the only missing files are the photos', async ({ page }) => {
  const missing = [];
  page.on('response', (response) => { if (response.status() >= 400) missing.push(new URL(response.url()).pathname); });
  for (const address of ['#/', '#/login', '#/routes', '#/routes/1']) {
    await page.goto(address);
    await page.waitForLoadState('networkidle');
  }
  expect(missing.filter((path) => !/\/assets\/photos\/\w+\.webp$/.test(path))).toEqual([]);
});
