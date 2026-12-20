import { expect, test } from './helpers.js';

test('the figures on the landing page match the API', async ({ page, request }) => {
  const { routes, total } = await (await request.get('http://localhost:3000/api/routes?limit=100')).json();
  const lowestFare = Math.min(...routes.map((route) => route.fareGhs));

  await page.goto('');
  const figures = page.locator('.figures');
  await expect(figures).toContainText(`approved routes${total}`);
  await expect(figures).toContainText(`lowest fareGH₵${lowestFare.toFixed(2)}`);
  await expect(page.locator('.network-line')).toHaveCount(total);
});

test('choosing a stop in the diagram lists its routes', async ({ page }) => {
  await page.goto('');
  const circle = page.getByRole('button', { name: 'Circle, 7 routes' });
  await circle.click();
  await expect(circle).toHaveAttribute('aria-pressed', 'true');
  const board = page.locator('.stop-board');
  await expect(board.getByRole('heading', { name: 'Circle' })).toBeVisible();
  await expect(board.getByRole('link')).toHaveCount(7);
  await expect(page.locator('.network-line.is-dimmed')).toHaveCount(15);

  await board.getByRole('button', { name: 'Show every stop' }).click();
  await expect(board.getByRole('heading', { name: 'Choose a stop' })).toBeVisible();
  await expect(circle).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(board.getByRole('heading', { name: 'Circle' })).toBeVisible();
});

test('no line or car is drawn over the name of a stop', async ({ page, viewport }) => {
  await page.goto('');
  await expect(page.locator('.network-stop')).toHaveCount(18);
  const covered = await page.evaluate(() => {
    const strokes = [...document.querySelectorAll('.network-line__stroke')];
    const points = strokes.flatMap((stroke) =>
      Array.from({ length: 400 }, (_, i) => stroke.getPointAtLength((stroke.getTotalLength() * i) / 399)));
    return [...document.querySelectorAll('.network-stop')].map((stop) => {
      const name = stop.querySelector('.network-stop__name');
      const box = name.getBBox();
      return {
        name: name.textContent,
        isCovered: points.some(({ x, y }) =>
          x > box.x && x < box.x + box.width && y > box.y && y < box.y + box.height),
        hasPlate: stop.querySelector('.network-stop__plate') !== null,
      };
    }).filter(({ isCovered }) => isCovered);
  });
  // Phones have too little room to lead every line around every name, so a plate hides the line there.
  if (viewport.width < 640) expect(covered.filter(({ hasPlate }) => !hasPlate)).toEqual([]);
  else expect(covered).toEqual([]);
});

test('the tickets fill the panel beside the reports', async ({ page, viewport }) => {
  test.skip(viewport.width < 960, 'Narrow screens stack the two');
  await page.goto('');
  await expect(page.locator('.preview .ticket')).toHaveCount(4);
  await expect(page.locator('.preview .report').first()).toBeVisible();
  const bottomOf = (selector) => page.locator(selector).last().evaluate((element) =>
    element.getBoundingClientRect().bottom);
  expect(Math.abs(await bottomOf('.preview .ticket') - await bottomOf('.preview .report'))).toBeLessThan(40);
});

test('the diagram can be filtered by mode and paused', async ({ page }) => {
  await page.goto('');
  await page.locator('.network').getByRole('radio', { name: 'Bus' }).check();
  await expect(page.locator('.network-line:not(.is-dimmed)')).toHaveCount(4);

  const car = page.locator('.network-car').first();
  const position = () => car.getAttribute('transform');
  const moving = await position();
  await expect.poll(position).not.toBe(moving);

  await page.getByRole('button', { name: 'Pause' }).click();
  const stopped = await position();
  await page.waitForTimeout(400);
  expect(await position()).toBe(stopped);
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('the diagram is finished and still', async ({ page }) => {
    await page.goto('');
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
    await expect(page.locator('.network-vehicles')).toBeHidden();
  });
});

test('the fare slider counts the routes within a budget', async ({ page }) => {
  await page.goto('');
  const slider = page.getByLabel('The most I want to pay');
  await slider.press('Home');
  await expect(page.getByText('1 of 22 routes')).toBeVisible();
  await slider.press('End');
  await expect(page.getByText('22 of 22 routes')).toBeVisible();
});

test('the closing search opens the directory with the journey filled in', async ({ page }) => {
  await page.goto('');
  const search = page.getByRole('search', { name: 'Journey' });
  await search.getByLabel('From').fill('Kaneshie');
  await search.getByLabel('To').fill('Osu');
  await search.getByRole('button', { name: 'Find a route' }).click();
  await expect(page.getByLabel('From', { exact: true })).toHaveValue('Kaneshie');
  await expect(page.getByRole('main').getByRole('article')).toHaveCount(1);
});
