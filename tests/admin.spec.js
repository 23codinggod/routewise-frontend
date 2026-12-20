// What an admin sees and who is kept out. These tests read shared data but never change it.
import { API, expect, logInAs, logInAsAdmin, test } from './helpers.js';

const ADMIN_PAGES = {
  '#/admin': 'Overview',
  '#/admin/routes': 'Check routes',
  '#/admin/reports': 'Check reports',
  '#/admin/guide': 'Edit the guide',
};

const HOURS = Array.from({ length: 24 }, (_, hour) => ({ hour, reports: 0, averageDelayMinutes: null }));
const STATS = {
  totalRoutes: 22,
  pendingRoutes: 2,
  delayUpdates: 9,
  activeCommuters: 5,
  reportsByHour: HOURS.map((row) => {
    if (row.hour === 7) return { hour: 7, reports: 5, averageDelayMinutes: 30 };
    if (row.hour === 17) return { hour: 17, reports: 3, averageDelayMinutes: 20 };
    return row;
  }),
};

const makeRoute = (id, changes = {}) => ({
  id,
  status: 'pending',
  mode: 'bus',
  origin: { id: 1, name: `Stop ${id}` },
  destination: { id: 2, name: 'Osu' },
  fareGhs: 5,
  travelMinutes: 30,
  peakNote: 'Slow after 5pm.',
  createdAt: new Date().toISOString(),
  ...changes,
});

const answer = (page, path, json) => page.route(`${API}${path}`, (route) => route.fulfill({ json }));

for (const [address, heading] of Object.entries(ADMIN_PAGES)) {
  test(`an admin can open ${address}, with no console errors`, async ({ page }) => {
    const problems = [];
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });
    await logInAsAdmin(page);
    await page.goto(address);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('navigation', { name: 'Admin' }).locator('[aria-current=page]')).toHaveAttribute('href', address);
    expect(problems).toEqual([]);
  });

  test(`a commuter is kept out of ${address}`, async ({ page }) => {
    const adminRequests = [];
    page.on('request', (request) => {
      if (request.url().startsWith(`${API}/admin`)) adminRequests.push(request.url());
    });
    await logInAs(page);
    await page.goto(address);
    await expect(page.getByRole('heading', { level: 1, name: 'Admins only' })).toBeVisible();
    await expect(page.getByText('which is a commuter account')).toBeVisible();
    await expect(page.getByRole('main').getByRole('link', { name: 'Log in' })).toHaveCount(0);
    expect(adminRequests).toEqual([]);
  });

  test(`a visitor is kept out of ${address}, and can log in to reach it`, async ({ page }) => {
    await page.goto(address);
    await expect(page.getByRole('heading', { level: 1, name: 'Admins only' })).toBeVisible();
    await page.getByRole('main').getByRole('link', { name: 'Log in' }).click();
    await page.getByLabel('Email').fill('admin@example.com');
    await page.getByLabel('Password', { exact: true }).fill('admin12345');
    await page.getByRole('main').getByRole('button', { name: 'Log in' }).click();
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
  });
}

test('the API itself refuses commuters and visitors', async ({ page }) => {
  const token = await logInAs(page);
  for (const path of ['/admin/stats', '/admin/routes', '/admin/reports']) {
    const asCommuter = await page.request.get(API + path, { headers: { Authorization: `Bearer ${token}` } });
    expect(asCommuter.status()).toBe(403);
    expect((await page.request.get(API + path)).status()).toBe(401);
  }
});

test('someone who has just lost the admin role is told so', async ({ page }) => {
  await logInAsAdmin(page);
  await page.goto('#/admin');
  await expect(page.locator('.waiting')).toBeVisible();
  await page.route(`${API}/admin/**`, (route) =>
    route.fulfill({ status: 403, json: { error: { message: 'Only admins can do this.' } } }));
  await page.getByRole('navigation', { name: 'Admin' }).getByRole('link', { name: 'Routes' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Admins only' })).toBeVisible();
});

test('a commuter sees no link to the admin pages', async ({ page }) => {
  await logInAs(page);
  await page.goto('#/guide');
  await expect(page.locator('a[href="#/profile"]').first()).toBeAttached();
  await expect(page.locator('a[href^="#/admin"]')).toHaveCount(0);
});

test('an admin reaches the admin pages from the menu and the footer', async ({ page, viewport }) => {
  await logInAsAdmin(page);
  await page.goto('#/guide');
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Admin', exact: true })).toBeVisible();
  const hasMenu = viewport.width < 1120;
  if (hasMenu) await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('navigation', { name: hasMenu ? 'Menu' : 'Main' }).getByRole('link', { name: 'Admin', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Overview' })).toBeVisible();
});

test('the overview shows the totals, the chart and a table of the same numbers', async ({ page, isMobile }) => {
  await answer(page, '/admin/stats', STATS);
  await logInAsAdmin(page);
  await page.goto('#/admin');
  await expect(page.getByRole('heading', { name: '2 routes are waiting for review' })).toBeVisible();
  for (const [label, count] of [['Total routes', '22'], ['Delay updates', '9'], ['Active commuters', '5']]) {
    await expect(page.locator('.totals__item').filter({ hasText: label }).locator('.totals__count')).toHaveText(count);
  }
  await expect(page.locator('.hour-chart__hour')).toHaveCount(24);
  await expect(page.locator('.hour-chart__bar')).toHaveCount(2);
  await expect(page.getByText('The busiest hour is 7am to 8am, with 5 reports.')).toBeVisible();

  const heights = await page.locator('.hour-chart__bar').evaluateAll((bars) =>
    bars.map((bar) => Number(bar.getAttribute('height')) - 4));
  expect(heights[1] / heights[0]).toBeCloseTo(3 / 5);

  if (!isMobile) {
    await page.locator('.hour-chart__hour').nth(17).hover();
    await expect(page.getByText('5pm to 6pm: 3 reports, 20 min delay on average')).toBeVisible();
  }

  await page.getByText('Show as a table').click();
  const table = page.getByRole('table', { name: 'Delay reports by hour of the day, Accra time' });
  await expect(table.getByRole('row')).toHaveCount(25);
  await expect(table.getByRole('row', { name: '7am to 8am' })).toContainText('530 min');
  await expect(table.getByRole('row', { name: '11pm to 12am' })).toContainText('None');
});

test('the overview of an empty site still makes sense', async ({ page }) => {
  await answer(page, '/admin/stats', {
    totalRoutes: 0, pendingRoutes: 0, delayUpdates: 0, activeCommuters: 0, reportsByHour: HOURS,
  });
  await logInAsAdmin(page);
  await page.goto('#/admin');
  await expect(page.getByRole('heading', { name: '0 routes are waiting for review' })).toBeVisible();
  await expect(page.getByText('No reports to show yet.')).toBeVisible();
  await expect(page.locator('.hour-chart')).toHaveCount(0);
});

test('empty lists say what will appear there', async ({ page }) => {
  await answer(page, '/admin/routes*', { routes: [], total: 0 });
  await answer(page, '/admin/reports*', { reports: [], total: 0 });
  await answer(page, '/guide/entries', { entries: [] });
  await logInAsAdmin(page);
  await page.goto('#/admin/routes');
  await expect(page.getByRole('heading', { name: 'Nothing is waiting' })).toBeVisible();
  await page.goto('#/admin/reports?flagged=true');
  await expect(page.getByRole('radio', { name: 'Flagged', exact: true })).toBeChecked();
  await expect(page.getByRole('heading', { name: 'Nothing is flagged' })).toBeVisible();
  await page.goto('#/admin/guide');
  await expect(page.getByRole('heading', { name: 'The guide is empty' })).toBeVisible();
});

for (const [address, path] of [
  ['#/admin', '/admin/stats'], ['#/admin/routes', '/admin/routes*'],
  ['#/admin/reports', '/admin/reports*'], ['#/admin/guide', '/guide/entries'],
]) {
  test(`${address} can be tried again after a failure`, async ({ page }) => {
    let isDown = true;
    await page.route(API + path, (route) => (isDown ? route.abort() : route.continue()));
    await logInAsAdmin(page);
    await page.goto(address);
    await expect(page.getByText('We could not reach the RouteWise server.')).toBeVisible();
    isDown = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(page.getByText('We could not reach the RouteWise server.')).toBeHidden();
    await expect(page.locator('.totals, .review-item, .guide-editor__entry').first()).toBeVisible();
  });
}

test('a sleeping server shows grey shapes and the waking message', async ({ page }) => {
  await page.route(`${API}/admin/stats`, async (route) => {
    await new Promise((resolve) => { setTimeout(resolve, 6_000); });
    await route.continue();
  });
  await logInAsAdmin(page);
  await page.goto('#/admin');
  await expect(page.locator('.skeleton').first()).toBeVisible();
  await expect(page.getByText('Waking the server.')).toBeVisible();
  await expect(page.locator('.totals')).toBeVisible();
  await expect(page.getByText('Waking the server.')).toBeHidden();
});

test('long lists show 10 at a time, and an open form survives "Show more"', async ({ page }) => {
  const routes = Array.from({ length: 13 }, (_, index) => makeRoute(index + 1));
  await answer(page, '/admin/routes*', { routes, total: 13 });
  await logInAsAdmin(page);
  await page.goto('#/admin/routes');
  await expect(page.getByText('13 routes')).toBeVisible();
  await expect(page.locator('.review-item')).toHaveCount(10);
  await page.getByRole('button', { name: 'Edit Stop 2 to Osu' }).click();
  await page.getByLabel('Usual fare').fill('9');
  await page.getByRole('button', { name: 'Show 3 more' }).click();
  await expect(page.locator('.review-item')).toHaveCount(13);
  await expect(page.locator('.review-item').nth(10)).toBeFocused();
  await expect(page.getByLabel('Usual fare')).toHaveValue('9');
});

test('two edit forms can be open at once, each with its own labels', async ({ page }) => {
  await answer(page, '/admin/routes*', { routes: [makeRoute(1), makeRoute(2)], total: 2 });
  await logInAsAdmin(page);
  await page.goto('#/admin/routes');
  await page.getByRole('button', { name: 'Edit Stop 1 to Osu' }).click();
  await page.getByRole('button', { name: 'Edit Stop 2 to Osu' }).click();
  for (const name of ['Stop 1', 'Stop 2']) {
    await expect(page.getByRole('form', { name: `Edit ${name} to Osu` }).getByLabel('From', { exact: true })).toHaveValue(name);
  }
});

test('a refused approval explains why and keeps the route', async ({ page }) => {
  await answer(page, '/admin/routes?*', { routes: [makeRoute(1)], total: 1 });
  await page.route(`${API}/admin/routes/1`, (route) => route.fulfill({
    status: 409, json: { error: { message: 'There is already an approved entry for this journey and mode.' } },
  }));
  await logInAsAdmin(page);
  await page.goto('#/admin/routes');
  await page.getByRole('button', { name: 'Approve Stop 1 to Osu' }).click();
  await expect(page.getByText('There is already an approved entry for this journey and mode.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve Stop 1 to Osu' })).toBeEnabled();
});

test('a failed removal is explained in the dialog, and Cancel and Escape change nothing', async ({ page }) => {
  await answer(page, '/admin/routes?*', { routes: [makeRoute(1)], total: 1 });
  const deletions = [];
  await page.route(`${API}/admin/routes/1`, (route) => {
    deletions.push(route.request().method());
    return route.abort();
  });
  await logInAsAdmin(page);
  await page.goto('#/admin/routes');
  const remove = page.getByRole('button', { name: 'Remove Stop 1 to Osu' });
  const dialog = page.getByRole('dialog', { name: 'Remove Stop 1 to Osu?' });

  await remove.click();
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toBeHidden();
  await remove.click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  expect(deletions).toEqual([]);

  await remove.click();
  await dialog.getByRole('button', { name: 'Remove route' }).click();
  await expect(dialog.getByText('We could not reach the RouteWise server.')).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('.review-item')).toHaveCount(1);
});

test('the forms refuse what the API would refuse', async ({ page }) => {
  await answer(page, '/admin/routes*', { routes: [makeRoute(1)], total: 1 });
  await logInAsAdmin(page);
  await page.goto('#/admin/routes');
  await page.getByRole('button', { name: 'Edit Stop 1 to Osu' }).click();
  await page.getByLabel('From', { exact: true }).fill('');
  await page.getByLabel('Usual fare').fill('0');
  await page.getByLabel('Usual travel time in minutes').fill('301');
  await page.getByLabel('What happens at peak hours?').fill(' ');
  await page.getByRole('button', { name: 'Save changes' }).click();
  for (const message of ['Enter a place name.', 'The fare must be more than 0.',
    'The travel time can be at most 300 minutes.', 'Describe the delays at peak hours.']) {
    await expect(page.getByText(message)).toBeVisible();
  }

  await page.goto('#/admin/reports');
  await page.getByRole('button', { name: /^Flag as inaccurate/ }).first().click();
  await page.getByRole('button', { name: 'Flag report' }).click();
  await expect(page.getByText('Say why this report is inaccurate.')).toBeVisible();

  await page.goto('#/admin/guide');
  await page.getByRole('button', { name: 'Add an entry' }).click();
  await page.getByRole('button', { name: 'Add entry' }).click();
  for (const message of ['Enter a title.', 'Choose a category.', 'Write the advice.']) {
    await expect(page.getByText(message, { exact: true })).toBeVisible();
  }
});
