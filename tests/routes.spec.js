import { createCommuter, expect, test } from './helpers.js';

const tickets = (page) => page.getByRole('main').getByRole('article');

async function openFilters(page) {
  const more = page.locator('.filters__more');
  if (!(await more.evaluate((element) => element.open))) await more.locator('summary').click();
}

test('the directory can be searched by place, mode and fare', async ({ page }) => {
  await page.goto('#/routes');
  await expect(page.getByRole('status').filter({ hasText: '22 routes' })).toBeVisible();

  await page.getByLabel('From', { exact: true }).fill('circle');
  await expect(tickets(page)).toHaveCount(7);
  await openFilters(page);
  await page.getByRole('radio', { name: 'Tro-tro' }).check();
  await expect(tickets(page)).toHaveCount(6);
  await page.getByLabel('Highest fare').fill('7');
  await expect(tickets(page)).toHaveCount(2);
  await expect(page).toHaveURL(/origin=circle&mode=trotro&maxFare=7/);

  await page.reload();
  await expect(page.getByLabel('From', { exact: true })).toHaveValue('circle');
  await expect(tickets(page)).toHaveCount(2);
});

test('a ticket can be pressed straight after typing a search', async ({ page }) => {
  await page.goto('#/routes');
  await page.getByLabel('To', { exact: true }).fill('Osu');
  await expect(tickets(page)).toHaveCount(1);

  // Slows the API down, so a second search would leave the list empty long enough to miss the press.
  await page.route('http://localhost:3000/api/routes?*', async (route) => {
    await new Promise((resolve) => { setTimeout(resolve, 1_500); });
    await route.continue();
  });
  await page.getByLabel('To', { exact: true }).press('End');
  await tickets(page).getByRole('link', { name: 'Kaneshie to Osu' }).click({ timeout: 1_000 });
  await expect(page.getByRole('heading', { level: 1, name: 'Kaneshie to Osu' })).toBeVisible();
});

test('routes can be sorted and shown in steps', async ({ page }) => {
  await page.goto('#/routes');
  await expect(tickets(page)).toHaveCount(10);
  await page.getByRole('button', { name: 'Show 10 more' }).click();
  await expect(tickets(page)).toHaveCount(20);
  await page.getByRole('button', { name: 'Show 2 more' }).click();
  await expect(tickets(page)).toHaveCount(22);

  await openFilters(page);
  await page.getByLabel('Sort by').selectOption('cheapest');
  await expect(tickets(page).first()).toContainText('3.90');
  await page.getByLabel('Sort by').selectOption('dearest');
  await expect(tickets(page).first()).toContainText('15.60');
});

test('a search without matches offers a way out', async ({ page }) => {
  await page.goto('#/routes?origin=nowhere');
  await expect(page.getByRole('heading', { name: 'No routes match this search' })).toBeVisible();
  await page.getByRole('button', { name: 'Clear the search' }).click();
  await expect(tickets(page)).toHaveCount(10);
});

test('the map shows each place and its routes', async ({ page, viewport }) => {
  await page.goto('#/routes');
  if (viewport.width < 900) await page.getByRole('radio', { name: 'Map' }).check();
  await expect(page.locator('.map-pin')).toHaveCount(18);
  // Pressed from the keyboard, because pins in central Accra cover each other at this zoom.
  await page.getByRole('button', { name: 'Kasoa' }).press('Enter');
  await page.locator('.place-popup').getByRole('link', { name: /Kaneshie to Kasoa/ }).click();
  await expect(page.getByRole('heading', { name: 'Kaneshie to Kasoa' })).toBeVisible();
});

test('the map opens with every place in view', async ({ page, viewport }) => {
  await page.goto('#/routes');
  if (viewport.width < 900) await page.getByRole('radio', { name: 'Map' }).check();
  await expect(page.locator('.map-pin')).toHaveCount(18);
  const outside = () => page.evaluate(() => {
    const map = document.querySelector('.map-panel .leaflet-container, .map-panel.leaflet-container')
      .getBoundingClientRect();
    return [...document.querySelectorAll('.map-pin')].filter((pin) => {
      const { left, right, top, bottom } = pin.getBoundingClientRect();
      return left < map.left || right > map.right || top < map.top || bottom > map.bottom;
    }).map((pin) => pin.title);
  });
  await expect.poll(outside).toEqual([]);

  if (viewport.width >= 900) {
    const map = await page.locator('.leaflet-container').boundingBox();
    expect(map.y + map.height, 'bottom of the map').toBeLessThanOrEqual(viewport.height);
  }
});

test('on a touch screen one finger scrolls past the map', async ({ page, viewport, hasTouch }) => {
  test.skip(!hasTouch || viewport.width >= 900, 'Only for phones and tablets');
  await page.goto('#/routes');
  await page.getByRole('radio', { name: 'Map' }).check();
  const map = page.locator('.leaflet-container');
  await expect(map).toHaveCSS('touch-action', 'pan-x pan-y');
  await expect(map).not.toHaveClass(/leaflet-touch-drag/);
  await expect(page.getByText('Use two fingers to move the map')).toBeVisible();
});

test('the phone list does not download the map', async ({ page, viewport }) => {
  test.skip(viewport.width >= 900, 'The map is always visible on wide screens');
  const downloads = [];
  page.on('request', (request) => downloads.push(request.url()));
  await page.goto('#/routes');
  await expect(tickets(page)).toHaveCount(10);
  expect(downloads.filter((url) => url.includes('leaflet'))).toEqual([]);
});

test('a ticket opens the route with its peak note and reports', async ({ page }) => {
  await page.goto('#/routes?origin=circle&destination=madina');
  await tickets(page).getByRole('link', { name: 'Circle to Madina' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Circle to Madina' })).toBeVisible();
  await expect(page.getByText('Slow from 37 to Atomic Junction')).toBeVisible();
  await expect(page.getByText('Cars barely moving at Shiashie.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Log in to save this route' })).toBeVisible();
  await expect(page).toHaveTitle('Circle to Madina | RouteWise');
});

test('a route that does not exist says so', async ({ page }) => {
  await page.goto('#/routes/999999');
  await expect(page.getByRole('heading', { name: 'We could not find this route' })).toBeVisible();
});

test('a commuter can save a route, see it on the saved page, and remove it', async ({ page }) => {
  await createCommuter(page);
  await page.goto('#/routes?origin=circle&destination=legon');
  const save = page.getByRole('button', { name: 'Save Circle to Legon' });
  await save.click();
  await expect(save).toHaveAttribute('aria-pressed', 'true');

  await page.goto('#/saved');
  await expect(tickets(page)).toHaveCount(1);
  await save.click();
  await expect(tickets(page)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'No saved routes yet' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'No saved routes yet' })).toBeVisible();
});

test('removing one saved route keeps the others and moves the focus to the next', async ({ page }) => {
  await createCommuter(page);
  await page.goto('#/routes?origin=circle&mode=trotro&maxFare=7');
  for (const name of ['Circle to Kaneshie', 'Circle to Legon']) {
    await page.getByRole('button', { name: `Save ${name}` }).click();
    await expect(page.getByText(`Saved ${name}.`)).toBeVisible();
  }
  await page.goto('#/saved');
  await page.getByRole('button', { name: 'Save Circle to Legon' }).click();
  await expect(tickets(page)).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Save Circle to Kaneshie' })).toBeFocused();
});

test('a saved route stays on the page when removing it fails', async ({ page }) => {
  await createCommuter(page);
  await page.goto('#/routes/1');
  await page.getByRole('button', { name: 'Save Circle to Madina' }).click();
  await expect(page.getByText('Saved Circle to Madina.')).toBeVisible();
  await page.route('http://localhost:3000/api/me/saved-routes/*', (route) => route.abort());
  await page.goto('#/saved');
  await page.getByRole('button', { name: 'Save Circle to Madina' }).click();
  await expect(page.getByText('We could not reach the RouteWise server.')).toBeVisible();
  await expect(tickets(page)).toHaveCount(1);
});

test('a commuter can save from the route page', async ({ page }) => {
  await createCommuter(page);
  await page.goto('#/routes/1');
  await page.getByRole('button', { name: 'Save Circle to Madina' }).click();
  await expect(page.getByText('Saved Circle to Madina.')).toBeVisible();
});

test('a contributed route waits for review, and its text is never read as HTML', async ({ page }) => {
  await createCommuter(page);
  await page.goto('#/contribute');
  await page.getByLabel('From', { exact: true }).fill('<img src=x onerror=alert(1)>');
  await page.getByLabel('To', { exact: true }).fill('Haatso');
  await page.getByRole('radio', { name: 'Shared taxi' }).check();
  await page.getByLabel('Usual fare').fill('6.5');
  await page.getByLabel('Usual travel time in minutes').fill('25');
  await page.getByLabel('What happens at peak hours?').fill('Slow near the school from 7am.');
  await page.getByRole('button', { name: 'Send for review' }).click();

  await expect(page.getByRole('heading', { name: 'Sent for review' })).toBeVisible();
  await expect(page.getByText('Waiting for review')).toBeVisible();
  await expect(page.getByText('<img src=x onerror=alert(1)>').first()).toBeVisible();
  await expect(page.locator('main img[src="x"]')).toHaveCount(0);

  await page.getByRole('link', { name: 'See my contributions' }).click();
  await expect(tickets(page)).toHaveCount(1);
  await expect(tickets(page)).toContainText('6.50');
});

test('the contribution form explains what is missing', async ({ page }) => {
  await createCommuter(page);
  await page.goto('#/contribute');
  await page.getByLabel('From', { exact: true }).fill('Osu');
  await page.getByLabel('To', { exact: true }).fill('osu');
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(page.getByText('Choose tro-tro, shared taxi or bus.')).toBeVisible();
  await expect(page.getByText('Enter the fare as a number.')).toBeVisible();

  // Only the API knows that both names are the same place.
  await page.getByRole('radio', { name: 'Bus' }).check();
  await page.getByLabel('Usual fare').fill('5');
  await page.getByLabel('Usual travel time in minutes').fill('10');
  await page.getByLabel('What happens at peak hours?').fill('None.');
  await page.getByRole('button', { name: 'Send for review' }).click();
  await expect(page.getByLabel('To', { exact: true })).toHaveAttribute('aria-invalid', 'true');
});
