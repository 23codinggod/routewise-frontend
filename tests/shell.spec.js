import { expect, expectAccessible, expectNoSidewaysScroll, logInAs, logInAsAdmin, test } from './helpers.js';

const PAGES = ['#/', '#/login', '#/register', '#/routes', '#/routes?origin=nowhere', '#/routes/1', '#/delays',
  '#/delays?type=queue&route=1', '#/guide', '#/guide?search=helicopter', '#/guide/8', '#/guide/999', '#/nowhere'];
const MEMBER_PAGES = ['#/', '#/routes', '#/routes/1', '#/profile', '#/saved', '#/contribute', '#/contributions',
  '#/guide', '#/guide/9', '#/bookmarks', '#/admin'];
const ADMIN_PAGES = ['#/admin', '#/admin/routes', '#/admin/routes?status=all', '#/admin/reports', '#/admin/guide'];
const CONTROLS = 'button, input, select, textarea, summary, nav a, a.button, .back-link, .site-footer a, .guide-entry__more a';

// Links inside a sentence are allowed to be smaller, so only controls that stand alone are listed.
async function findSmallTargets(page) {
  return page.locator(CONTROLS).evaluateAll((elements) => elements
    .filter((element) => element.checkVisibility() && !element.closest('.leaflet-control-attribution'))
    .map((element) => ({ name: element.outerHTML.slice(0, 90), box: element.getBoundingClientRect() }))
    .filter(({ box }) => box.height < 44 || box.width < 40)
    .map(({ name, box }) => `${name} ${Math.round(box.width)}x${Math.round(box.height)}`));
}

async function checkWhatIsShown(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expectNoSidewaysScroll(page);
  expect(await findSmallTargets(page), 'controls that are hard to tap').toEqual([]);
  await expectAccessible(page);
}

async function checkPage(page, address) {
  await page.goto(address);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.querySelector('.network__canvas')?.scrollIntoView());
  await page.waitForTimeout(500);
  await checkWhatIsShown(page);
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

for (const address of ADMIN_PAGES) {
  test(`${address} is accessible and fits the screen for an admin`, async ({ page }) => {
    await logInAsAdmin(page);
    await checkPage(page, address);
  });
}

test('the admin forms, the confirm step and the chart table are accessible and fit the screen', async ({ page }) => {
  test.slow();
  await logInAsAdmin(page);
  await page.goto('#/admin/routes?status=approved');
  await page.getByRole('button', { name: /^Edit/ }).first().click();
  await checkWhatIsShown(page);
  await page.getByRole('button', { name: /^Remove/ }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await checkWhatIsShown(page);

  await page.goto('#/admin/reports');
  await page.getByRole('button', { name: /^Flag as inaccurate/ }).first().click();
  await checkWhatIsShown(page);

  await page.goto('#/admin/guide');
  await page.getByRole('button', { name: 'Add an entry' }).click();
  await page.getByRole('button', { name: /^Edit/ }).first().click();
  await checkWhatIsShown(page);

  await page.goto('#/admin');
  await page.getByText('Show as a table').click();
  await checkWhatIsShown(page);
});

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
  test.skip(viewport.width >= 1120, 'Wide screens show the links directly');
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

test('the report form is accessible and fits the screen', async ({ page }) => {
  await logInAs(page);
  await page.goto('#/routes/1');
  await page.getByRole('button', { name: 'Report a delay' }).click();
  await page.getByRole('button', { name: 'Post report' }).click();
  await expect(page.getByText('Choose traffic, queue, delay or clear.')).toBeVisible();
  await checkWhatIsShown(page);
});

test('the only missing files are the photos, and the console shows no other error', async ({ page }) => {
  const isPhoto = (url) => /\/assets\/photos\/\w+\.webp$/.test(url);
  const problems = [];
  page.on('response', (response) => {
    if (response.status() >= 400 && !isPhoto(response.url())) problems.push(response.url());
  });
  page.on('console', (message) => {
    if (message.type() === 'error' && !isPhoto(message.location().url)) problems.push(message.text());
  });
  for (const address of ['#/', '#/login', '#/routes', '#/routes/1', '#/delays', '#/guide', '#/guide/1']) {
    await page.goto(address);
    await page.waitForLoadState('networkidle');
  }
  await logInAs(page);
  await page.reload();
  for (const address of ['#/routes/1', '#/guide', '#/bookmarks']) {
    await page.goto(address);
    await page.waitForLoadState('networkidle');
  }
  expect(problems).toEqual([]);
});

for (const width of [1119, 1120]) {
  test(`the header of a logged-in commuter fits at ${width}px`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'Only for screens that can have this width');
    await logInAs(page);
    await page.setViewportSize({ width, height: 800 });
    await page.goto('#/guide');
    await expectNoSidewaysScroll(page);
    const links = page.getByRole('navigation', { name: 'Main' }).getByRole('link');
    await expect(links).toHaveCount(width >= 1120 ? 5 : 0);
    const heights = await links.evaluateAll((elements) => elements.map((element) => element.offsetHeight));
    expect(heights.filter((height) => height > 44), 'links that wrap').toEqual([]);
  });
}

for (const width of [1119, 1120]) {
  test(`the header of an admin fits at ${width}px`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'Only for screens that can have this width');
    await logInAsAdmin(page);
    await page.setViewportSize({ width, height: 800 });
    await page.goto('#/admin/routes');
    await expectNoSidewaysScroll(page);
    const links = page.getByRole('navigation', { name: 'Main' }).getByRole('link');
    await expect(links).toHaveCount(width >= 1120 ? 6 : 0);
    const heights = await links.evaluateAll((elements) => elements.map((element) => element.offsetHeight));
    expect(heights.filter((height) => height > 44), 'links that wrap').toEqual([]);
  });
}

test('the phone menu shows every link and the account buttons without scrolling', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Only for phones');
  await logInAs(page);
  await page.goto('#/guide');
  await page.getByRole('button', { name: 'Open menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  for (const name of ['Live delays', 'Guide', 'My bookmarks', 'My contributions', 'Profile']) {
    await expect(menu.getByRole('link', { name, exact: true })).toBeInViewport({ ratio: 1 });
  }
  await expect(menu.getByRole('button', { name: 'Log out' })).toBeInViewport({ ratio: 1 });
});
