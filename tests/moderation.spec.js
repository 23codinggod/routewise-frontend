// An admin's decisions, against the real API. They change what every visitor sees, and other tests
// count routes and guide entries, so "npm test" runs these on their own afterwards.
import { API, expect, logInAsAdmin, test } from './helpers.js';

const HTML = '<img src=x onerror=alert(1)>';
const tag = { tag: '@changes-shared-data' };

// Unique names, because the same test runs on several devices at the same time.
const unique = (word) => `${word} ${crypto.randomUUID().slice(0, 8)}`;
const expectPlainText = (page) => expect(page.locator('main img[src="x"]')).toHaveCount(0);

async function send(page, token, method, path, data) {
  const response = await page.request.fetch(API + path, { method, data, headers: { Authorization: `Bearer ${token}` } });
  expect(response.ok(), `${method} ${path}`).toBe(true);
  return response.status() === 204 ? null : response.json();
}

async function addRoute(page, token, { status, ...changes } = {}) {
  const { route } = await send(page, token, 'POST', '/routes', {
    origin: unique('Origin'),
    destination: 'Osu',
    mode: 'bus',
    fareGhs: 5,
    travelMinutes: 30,
    peakNote: 'Slow after 5pm.',
    ...changes,
  });
  if (status) await send(page, token, 'PATCH', `/admin/routes/${route.id}`, { status });
  return route;
}

const removeRoute = (page, token, { id }) => send(page, token, 'DELETE', `/admin/routes/${id}`);
const itemFor = (page, name) => page.locator('.review-item').filter({ hasText: name });

test('a route is approved, edited and removed, and the directory follows at once', tag, async ({ page }) => {
  const token = await logInAsAdmin(page);
  const route = await addRoute(page, token);
  const { name } = route.origin;
  const directory = `#/routes?origin=${encodeURIComponent(name)}`;

  // Looking first makes the site remember an empty answer, which the approval has to clear.
  await page.goto(directory);
  await expect(page.getByRole('status').filter({ hasText: '0 routes' })).toBeVisible();

  await page.evaluate(() => { location.hash = '#/admin/routes'; });
  await page.getByRole('button', { name: `Approve ${name} to Osu` }).click();
  await expect(page.getByText(`Approved ${name} to Osu.`)).toBeVisible();
  await expect(itemFor(page, name)).toHaveCount(0);

  await page.evaluate((address) => { location.hash = address; }, directory);
  await expect(page.getByRole('main').getByRole('article')).toHaveCount(1);

  await page.evaluate(() => { location.hash = '#/admin/routes?status=approved'; });
  await page.getByRole('button', { name: `Edit ${name} to Osu` }).click();
  const form = page.getByRole('form', { name: `Edit ${name} to Osu` });
  await expect(form.getByLabel('From', { exact: true })).toHaveValue(name);
  await expect(form.getByRole('radio', { name: 'Bus' })).toBeChecked();
  await expect(form.getByLabel('What happens at peak hours?')).toHaveValue('Slow after 5pm.');
  await form.getByLabel('To', { exact: true }).fill('Madina');
  await form.getByRole('radio', { name: 'Tro-tro' }).check();
  await form.getByLabel('Usual fare').fill('7.25');
  await form.getByLabel('Usual travel time in minutes').fill('41');
  await form.getByLabel('What happens at peak hours?').fill(HTML);
  await form.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText(`Saved ${name} to Madina.`)).toBeVisible();
  const item = itemFor(page, name);
  await expect(item).toBeFocused();
  for (const text of ['Madina', 'Tro-tro', '7.25', '41 min', HTML]) await expect(item).toContainText(text);
  await expectPlainText(page);

  await page.getByRole('button', { name: `Remove ${name} to Madina` }).click();
  const dialog = page.getByRole('dialog', { name: `Remove ${name} to Madina?` });
  await dialog.getByRole('button', { name: 'Remove route' }).click();
  await expect(page.getByText(`Removed ${name} to Madina.`)).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await expect(itemFor(page, name)).toHaveCount(0);
  expect((await page.request.get(`${API}/routes/${route.id}`)).status()).toBe(404);
});

test('a rejected route leaves the queue and can still be approved later', tag, async ({ page }) => {
  const token = await logInAsAdmin(page);
  const route = await addRoute(page, token);
  const { name } = route.origin;
  await page.goto('#/admin/routes');
  await page.getByRole('button', { name: `Reject ${name} to Osu` }).click();
  await expect(itemFor(page, name)).toHaveCount(0);

  await page.getByRole('radio', { name: 'All' }).check();
  await expect(page).toHaveURL(/#\/admin\/routes\?status=all$/);
  await expect(itemFor(page, name)).toContainText('Not approved');
  await expect(page.getByRole('button', { name: `Reject ${name} to Osu` })).toHaveCount(0);
  await page.getByRole('button', { name: `Approve ${name} to Osu` }).click();
  await expect(itemFor(page, name).locator('.punch--done')).toBeVisible();
  await removeRoute(page, token, route);
});

test('an edit that repeats an approved route is explained', tag, async ({ page }) => {
  const token = await logInAsAdmin(page);
  const approved = await addRoute(page, token, { status: 'approved' });
  const other = await addRoute(page, token, { status: 'approved', mode: 'trotro', origin: approved.origin.name });
  await page.goto('#/admin/routes?status=approved');
  const item = itemFor(page, approved.origin.name).filter({ hasText: 'Tro-tro' });
  await item.getByRole('button', { name: /^Edit/ }).click();
  await item.getByRole('radio', { name: 'Bus' }).check();
  await item.getByRole('button', { name: 'Save changes' }).click();
  await expect(item.getByText('There is already an approved entry for this journey and mode.')).toBeVisible();
  await removeRoute(page, token, approved);
  await removeRoute(page, token, other);
});

test('a flagged report is hidden from commuters until it is unflagged', tag, async ({ page }) => {
  const token = await logInAsAdmin(page);
  const route = await addRoute(page, token, { status: 'approved' });
  const note = unique(HTML);
  await send(page, token, 'POST', `/routes/${route.id}/reports`, { type: 'queue', delayMinutes: 10, note });
  const item = itemFor(page, note);

  await page.goto('#/admin/reports');
  await expect(item).toContainText('by RouteWise Admin');
  await item.getByRole('button', { name: /^Flag as inaccurate/ }).click();
  await item.getByLabel('Why is it inaccurate?').fill(`The road was free. ${HTML}`);
  await item.getByRole('button', { name: 'Flag report' }).click();
  await expect(page.getByText('Flagged. Commuters no longer see it.')).toBeVisible();
  await expect(item).toContainText(`The road was free. ${HTML}`);
  await expect(item).toContainText('Flagged just now by RouteWise Admin');
  await expectPlainText(page);

  await page.goto(`#/routes/${route.id}`);
  await expect(page.getByText('Nobody has reported on this route yet.')).toBeVisible();

  await page.goto('#/admin/reports?flagged=true');
  await item.getByRole('button', { name: /^Unflag/ }).click();
  await expect(page.getByText('Unflagged. Commuters can see it again.')).toBeVisible();
  await expect(item).toHaveCount(0);
  await page.getByRole('radio', { name: 'Not flagged' }).check();
  await expect(item).toHaveCount(1);

  await page.goto(`#/routes/${route.id}`);
  await expect(page.getByText(note)).toBeVisible();
  await removeRoute(page, token, route);
});

test('a guide entry is created, edited and deleted, and the guide follows at once', tag, async ({ page }) => {
  await logInAsAdmin(page);
  const title = unique('Entry');
  await page.goto('#/guide');
  await expect(page.getByRole('main').getByRole('article').first()).toBeVisible();

  await page.evaluate(() => { location.hash = '#/admin/guide'; });
  await page.getByRole('button', { name: 'Add an entry' }).click();
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Category').selectOption({ label: 'Boarding safety' });
  await page.getByLabel('Advice').fill(HTML);
  await page.getByRole('button', { name: 'Add entry' }).click();
  await expect(page.getByText(`Added "${title}".`)).toBeVisible();
  const entry = page.getByRole('article').filter({ hasText: title });
  await expect(entry).toBeFocused();
  await expect(entry).toContainText(HTML);
  await expectPlainText(page);

  await page.evaluate(() => { location.hash = '#/guide'; });
  await expect(page.getByRole('main').getByRole('link', { name: title })).toBeVisible();

  await page.evaluate(() => { location.hash = '#/admin/guide'; });
  await page.getByRole('button', { name: `Edit ${title}` }).click();
  const form = page.getByRole('form', { name: `Edit ${title}` });
  await expect(form.getByLabel('Category')).toHaveValue('boarding-safety');
  await expect(form.getByLabel('Advice')).toHaveValue(HTML);
  await form.getByLabel('Title').fill(`${title} edited`);
  await form.getByLabel('Category').selectOption({ label: 'Commuter etiquette' });
  await form.getByRole('button', { name: 'Save changes' }).click();
  const etiquette = page.locator('.guide-topic').filter({ has: page.getByRole('heading', { name: 'Commuter etiquette', exact: true }) });
  await expect(etiquette.getByRole('heading', { name: `${title} edited` })).toBeVisible();

  await page.getByRole('button', { name: `Delete ${title} edited` }).click();
  const dialog = page.getByRole('dialog', { name: `Delete "${title} edited"?` });
  await dialog.getByRole('button', { name: 'Delete entry' }).click();
  await expect(page.getByText(`Deleted "${title} edited".`)).toBeVisible();
  await expect(entry).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add an entry' })).toBeFocused();
});

test('a guide title that is already used is explained', tag, async ({ page }) => {
  await logInAsAdmin(page);
  await page.goto('#/admin/guide');
  const taken = await page.locator('.guide-editor__entry h3').first().innerText();
  await page.getByRole('button', { name: 'Add an entry' }).click();
  await page.getByLabel('Title').fill(taken);
  await page.getByLabel('Category').selectOption({ index: 1 });
  await page.getByLabel('Advice').fill('Test.');
  await page.getByRole('button', { name: 'Add entry' }).click();
  await expect(page.getByText('There is already a guide entry with this title.')).toBeVisible();
});
