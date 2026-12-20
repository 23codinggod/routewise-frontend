// Problems that only show on a phone, above all on an iPhone.
import { expect, logInAsAdmin, test } from './helpers.js';

test.beforeEach(({ isMobile }) => {
  test.skip(!isMobile, 'Only for phones');
});

const FORM_BUTTONS = {
  '#/profile': 'Edit profile',
  '#/routes/1': 'Report a delay',
  '#/admin/routes': /^Edit/,
  '#/admin/reports': /^Flag as inaccurate/,
  '#/admin/guide': 'Add an entry',
};

test('form fields are large enough that iOS does not zoom in on them', async ({ page }) => {
  test.slow();
  await logInAsAdmin(page);
  for (const address of ['#/', '#/routes', '#/profile', '#/contribute', '#/delays', '#/guide', '#/routes/1',
    '#/admin/routes', '#/admin/reports', '#/admin/guide']) {
    await page.goto(address);
    const button = FORM_BUTTONS[address];
    if (button) await page.getByRole('button', { name: button }).first().click();
    await page.waitForLoadState('networkidle');
    const fields = page.locator('input:not([type=radio], [type=checkbox], [type=range]), select, textarea');
    const findSmallest = () => fields.evaluateAll((elements) => (elements.length === 0 ? 0
      : Math.min(...elements.map((element) => Number.parseFloat(getComputedStyle(element).fontSize)))));
    await expect.poll(findSmallest, address).toBeGreaterThanOrEqual(16);
  }
});

test('the header stays at the top while scrolling', async ({ page }) => {
  await page.goto('#/routes');
  await expect(page.getByRole('main').getByRole('article')).toHaveCount(10);
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(800);
  expect((await page.getByRole('banner').boundingBox()).y).toBe(0);
});

test('a tap on a stop chooses it', async ({ page }) => {
  await page.goto('');
  const kasoa = page.getByRole('button', { name: /^Kasoa/ });
  await kasoa.tap();
  await expect(kasoa).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.network-drawing')).toHaveCSS('touch-action', 'manipulation');
});

test('the page uses the whole screen and keeps clear of the notch', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('meta[name=viewport]')).toHaveAttribute('content', /viewport-fit=cover/);
});
