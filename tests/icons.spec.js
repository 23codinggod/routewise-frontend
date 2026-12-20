import { expect, logInAs, test } from './helpers.js';

// Outline icons cover between a few and about a third of their square. A shape that lost its
// outline covers nothing, and one that lost "fill: none" covers far more.
const LEAST_INK = 0.03;
const MOST_INK = 0.36;

async function measureInk(page, icon) {
  const picture = (await icon.screenshot({ animations: 'disabled' })).toString('base64');
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [image.width, image.height];
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, image.width, image.height).data;
    const isInk = (i) => Math.hypot(
      pixels[i] - pixels[0], pixels[i + 1] - pixels[1], pixels[i + 2] - pixels[2]) > 90;
    let ink = 0;
    for (let i = 0; i < pixels.length; i += 4) if (isInk(i)) ink += 1;
    return ink / (pixels.length / 4);
  }, picture);
}

// One of each icon per part of the page is enough: twenty tickets draw the same clock.
async function findBrokenIcons(page, area = page.locator('body')) {
  const broken = [];
  const seen = new Set();
  for (const icon of await area.locator('svg.icon').all()) {
    if (!(await icon.isVisible())) continue;
    const key = await icon.evaluate((element) =>
      `${element.firstElementChild.getAttribute('href').split('#')[1]} in .${element.parentElement.className}`);
    if (seen.has(key)) continue;
    seen.add(key);
    const ink = await measureInk(page, icon);
    if (ink < LEAST_INK || ink > MOST_INK) broken.push(`${key}: ${Math.round(ink * 100)}% ink`);
  }
  expect(seen.size, 'icons checked').toBeGreaterThan(0);
  return broken;
}

for (const address of ['#/', '#/login', '#/routes', '#/routes/1']) {
  test(`every icon on ${address} is drawn`, async ({ page }) => {
    await page.goto(address);
    await page.waitForLoadState('networkidle');
    expect(await findBrokenIcons(page)).toEqual([]);
  });
}

for (const address of ['#/routes', '#/saved', '#/contribute', '#/contributions']) {
  test(`every icon on ${address} is drawn when logged in`, async ({ page }) => {
    await logInAs(page);
    await page.goto(address);
    await page.waitForLoadState('networkidle');
    expect(await findBrokenIcons(page)).toEqual([]);
  });
}

test('every icon in the menu is drawn', async ({ page, viewport }) => {
  test.skip(viewport.width >= 960, 'Wide screens have no menu');
  await page.goto('#/routes');
  await page.getByRole('button', { name: 'Open menu' }).click();
  expect(await findBrokenIcons(page, page.getByRole('dialog'))).toEqual([]);
});

test('the header shows the theme and menu buttons at the right edge', async ({ page, viewport }) => {
  test.skip(viewport.width >= 960, 'Wide screens show the links directly');
  await page.goto('#/routes');
  const theme = page.locator('.site-header__bar .theme-toggle');
  const menu = page.getByRole('button', { name: 'Open menu' });
  await expect(theme).toBeVisible();
  await expect(menu).toBeVisible();

  const [themeBox, menuBox] = [await theme.boundingBox(), await menu.boundingBox()];
  for (const box of [themeBox, menuBox]) {
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
  expect(themeBox.x + themeBox.width).toBeLessThanOrEqual(menuBox.x);
  expect(viewport.width - (menuBox.x + menuBox.width)).toBeLessThanOrEqual(40);
});
