import { createCommuter, expect, logInAs, test } from './helpers.js';

// No other test reads the reports of this route, so the projects can all post to it.
const QUIET_ROUTE = '#/routes/16';

const reports = (page) => page.getByRole('main').locator('.report');

function makeReport(id, { minutesAgo, type = 'traffic', delayMinutes = 10, routeId = 1, note = `Report ${id}` }) {
  return {
    id, type, delayMinutes, routeId, note,
    mode: 'trotro',
    origin: { id: 1, name: 'Circle' },
    destination: { id: 2, name: 'Madina' },
    reporterName: 'Kofi',
    createdAt: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
  };
}

function answerWith(page, list) {
  return page.route('http://localhost:3000/api/reports?*', (route) => route.fulfill({ json: { reports: list } }));
}

test('a commuter can report a delay and sees it at once, and HTML stays text', async ({ page }) => {
  await createCommuter(page);
  await page.goto(QUIET_ROUTE);
  await page.getByRole('button', { name: 'Report a delay' }).click();
  const note = `<img src=x onerror=alert(1)> ${crypto.randomUUID()}`;
  await page.getByRole('radio', { name: 'Queue' }).check();
  await page.getByLabel('Extra minutes').fill('35');
  await page.getByLabel('Note').fill(note);
  await page.evaluate(() => { window.isSamePage = true; });
  await page.getByRole('button', { name: 'Post report' }).click();

  await expect(page.getByText('Your report is posted.')).toBeVisible();
  const newest = reports(page).first();
  await expect(newest).toContainText('Queue, 35 min');
  await expect(newest).toContainText(note);
  await expect(newest).toContainText('just now by Ama');
  await expect(newest).toContainText('Current');
  await expect(newest).not.toContainText('Mensah');
  await expect(page.locator('main img[src="x"]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Report a delay' })).toBeFocused();
  expect(await page.evaluate(() => window.isSamePage)).toBe(true);

  await page.goto('#/delays?route=16');
  await expect(reports(page).filter({ hasText: note })).toHaveCount(1);
});

test('minutes are optional, and a clear road has none', async ({ page }) => {
  await createCommuter(page);
  const sent = [];
  await page.route('http://localhost:3000/api/routes/16/reports', (route) => {
    sent.push(route.request().postDataJSON());
    const report = makeReport(900 + sent.length, { ...sent.at(-1), minutesAgo: 0 });
    return route.fulfill({ status: 201, json: { report } });
  });
  await page.goto(QUIET_ROUTE);

  await page.getByRole('button', { name: 'Report a delay' }).click();
  await page.getByRole('radio', { name: 'Traffic' }).check();
  await page.getByRole('button', { name: 'Post report' }).click();
  await expect(reports(page).first().locator('.badge')).toHaveText('Traffic');

  await page.getByRole('button', { name: 'Report a delay' }).click();
  await page.getByLabel('Extra minutes').fill('20');
  await page.getByRole('radio', { name: 'Clear' }).check();
  await expect(page.getByLabel('Extra minutes')).toBeHidden();
  await page.getByRole('button', { name: 'Post report' }).click();
  await expect(reports(page).first().locator('.badge')).toHaveText('Clear');
  expect(sent).toEqual([
    { type: 'traffic', delayMinutes: 0, note: '' },
    { type: 'clear', delayMinutes: 0, note: '' },
  ]);
});

test('the report form explains mistakes in the words of the API', async ({ page }) => {
  await logInAs(page);
  await page.goto('#/routes/1');
  await page.getByRole('button', { name: 'Report a delay' }).click();
  for (const [minutes, message] of [
    ['241', 'The delay can be at most 240 minutes.'],
    ['-5', 'The delay cannot be negative.'],
    ['2.5', 'Enter the delay in whole minutes.'],
  ]) {
    await page.getByLabel('Extra minutes').fill(minutes);
    await page.getByRole('button', { name: 'Post report' }).click();
    await expect(page.getByText(message)).toBeVisible();
  }
  await expect(page.getByText('Choose traffic, queue, delay or clear.')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: 'Post report' })).toHaveCount(0);
});

test('a report that could not be sent stays in the form', async ({ page }) => {
  await logInAs(page);
  await page.route('http://localhost:3000/api/routes/1/reports', (route) => route.abort());
  await page.goto('#/routes/1');
  await page.getByRole('button', { name: 'Report a delay' }).click();
  await page.getByRole('radio', { name: 'Delay' }).check();
  await page.getByLabel('Note').fill('Broken-down car');
  await page.getByRole('button', { name: 'Post report' }).click();
  await expect(page.getByText('We could not reach the RouteWise server.')).toBeVisible();
  await expect(page.getByLabel('Note')).toHaveValue('Broken-down car');
});

test('a visitor is asked to log in, and comes back to the route', async ({ page }) => {
  await page.goto('#/routes/1');
  await expect(page.getByRole('link', { name: 'Log in to report a delay' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Report a delay' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Log in to report a delay' }).click();
  await page.getByLabel('Email').fill('testuser@example.com');
  await page.getByLabel('Password', { exact: true }).fill('password123');
  await page.getByRole('main').getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('button', { name: 'Report a delay' })).toBeVisible();
  await expect(page).toHaveURL(/#\/routes\/1$/);
});

test('live delays can be filtered by type and route, and the address can be shared', async ({ page }) => {
  await page.goto('#/delays');
  await page.getByRole('radio', { name: 'Clear' }).check();
  await expect(reports(page).filter({ hasText: 'Madina to Legon' })).toBeVisible();
  await expect(reports(page).filter({ hasText: 'Traffic' })).toHaveCount(0);
  await expect(page).toHaveURL(/#\/delays\?type=clear$/);

  await page.getByRole('combobox', { name: 'Route' }).selectOption({ label: 'Circle to Madina, tro-tro' });
  await expect(page.getByRole('heading', { name: 'No reports match' })).toBeVisible();
  await page.getByRole('radio', { name: 'Traffic' }).check();
  await expect(reports(page)).toHaveCount(1);
  await expect(page).toHaveURL(/#\/delays\?type=traffic&route=1$/);

  await page.reload();
  await expect(page.getByRole('radio', { name: 'Traffic' })).toBeChecked();
  await expect(page.getByRole('combobox', { name: 'Route' }).locator('option:checked')).toHaveText('Circle to Madina, tro-tro');
  await expect(reports(page)).toHaveCount(1);
});

test('live delays are split at three hours, newest first', async ({ page }) => {
  await answerWith(page, [
    makeReport(3, { minutesAgo: 1 }), makeReport(2, { minutesAgo: 179 }), makeReport(1, { minutesAgo: 181 }),
  ]);
  await page.goto('#/delays');
  const group = (name) => page.locator('.board').filter({ has: page.getByRole('heading', { name }) });
  const recent = group('In the last 3 hours');
  await expect(recent.locator('.report__note')).toHaveText(['Report 3', 'Report 2']);
  await expect(recent.locator('.freshness')).toHaveText(['Current', 'Current']);
  await expect(recent.getByText('2 hr ago by Kofi')).toBeVisible();
  await expect(group('Earlier').locator('.report__note')).toHaveText(['Report 1']);
  await expect(group('Earlier').getByText('May have changed')).toBeVisible();
});

test('live delays show ten at a time', async ({ page }) => {
  await answerWith(page, Array.from({ length: 12 }, (_, i) => makeReport(i, { minutesAgo: i })));
  await page.goto('#/delays');
  await expect(reports(page)).toHaveCount(10);
  await page.getByRole('button', { name: 'Show 2 more' }).click();
  await expect(reports(page)).toHaveCount(12);
  await expect(reports(page).nth(10).getByRole('link')).toBeFocused();
});

test('without reports, the page and the route say so', async ({ page }) => {
  await answerWith(page, []);
  await page.goto('#/delays');
  await expect(page.getByRole('heading', { name: 'No reports yet' })).toBeVisible();
  await page.goto('#/routes/1');
  await expect(page.getByText('Nobody has reported on this route yet.')).toBeVisible();
});

test('live delays can be tried again after an error', async ({ page }) => {
  let isDown = true;
  await page.route('http://localhost:3000/api/reports?*', (route) => (isDown ? route.abort() : route.continue()));
  await page.goto('#/delays');
  await expect(page.getByRole('heading', { name: 'This did not load' })).toBeVisible();
  await page.getByRole('radio', { name: 'Queue' }).check();
  await expect(page.getByRole('heading', { name: 'This did not load' })).toBeVisible();
  isDown = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(reports(page).first()).toContainText('Queue');
});

test('live delays show the waking message while the server starts', async ({ page }) => {
  await page.route('http://localhost:3000/api/reports?*', async (route) => {
    await new Promise((resolve) => { setTimeout(resolve, 6_000); });
    await route.continue();
  });
  await page.goto('#/delays');
  await expect(page.getByText('Waking the server.')).toBeVisible();
  await expect(reports(page).first()).toBeVisible();
  await expect(page.getByText('Waking the server.')).toBeHidden();
});

test('only a current report that is not clear turns a route red', async ({ page }) => {
  await answerWith(page, [
    makeReport(9, { routeId: 2, minutesAgo: 2, type: 'clear', delayMinutes: 0 }),
    makeReport(8, { routeId: 1, minutesAgo: 5, type: 'queue', delayMinutes: 0 }),
    makeReport(7, { routeId: 2, minutesAgo: 9 }),
    makeReport(6, { routeId: 3, minutesAgo: 181 }),
  ]);
  await page.goto('');
  await expect(page.locator('.network-line')).toHaveCount(22);
  await expect(page.locator('.network-line.is-delayed')).toHaveCount(1);

  await page.goto('#/routes?origin=circle&destination=madina');
  await expect(page.getByRole('article').locator('.badge')).toHaveText('Queue');
  await page.goto('#/routes?origin=circle&destination=kaneshie');
  await expect(page.getByRole('article').getByRole('link', { name: 'Circle to Kaneshie' })).toBeVisible();
  await expect(page.getByRole('article').locator('.badge')).toHaveCount(0);
});

test('routes still show when the reports do not load', async ({ page }) => {
  await page.route('http://localhost:3000/api/reports?*', (route) => route.abort());
  await page.goto('#/routes');
  await expect(page.getByRole('main').getByRole('article')).toHaveCount(10);
});
