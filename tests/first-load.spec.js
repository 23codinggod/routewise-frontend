import { expect, expectAccessible, expectNoSidewaysScroll, test } from './helpers.js';

// Holds back every script except the small one in the head, as on a slow connection.
test.beforeEach(async ({ page }) => {
  await page.route('**/js/main.js', (route) => route.abort());
});

test('the landing page shows its headline and grey shapes before the scripts arrive', async ({ page }) => {
  await page.goto('');
  await expect(page.getByRole('heading', { name: 'Know the fare before you board.' })).toBeVisible();
  await expect(page.locator('.first-view--landing .skeleton').first()).toBeVisible();
  await expect(page.locator('.first-view--page')).toBeHidden();
  await expect(page.getByRole('banner').getByRole('link', { name: 'RouteWise' })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
});

test('other pages show plain grey shapes, not the landing page', async ({ page }) => {
  await page.goto('#/routes');
  await expect(page.locator('.first-view--page .skeleton').first()).toBeVisible();
  await expect(page.locator('.first-view--landing')).toBeHidden();
});
