// Saves a picture of every page for a person to look at: npx playwright test screenshots
import { logInAs, logInAsAdmin, test } from './helpers.js';

test.use({ realMap: true });

const PUBLIC_PAGES = {
  landing: '#/',
  login: '#/login',
  register: '#/register',
  directory: '#/routes',
  'directory-filtered': '#/routes?origin=circle&mode=trotro&maxFare=9',
  'directory-empty': '#/routes?origin=nowhere',
  detail: '#/routes/1',
  'detail-no-reports': '#/routes/9',
  delays: '#/delays',
  'delays-filtered': '#/delays?type=queue&route=1',
  guide: '#/guide',
  'guide-filtered': '#/guide?category=belongings&search=phone',
  'guide-empty': '#/guide?search=helicopter',
  'guide-entry': '#/guide/8',
  'not-found': '#/nowhere',
};
const MEMBER_PAGES = {
  'directory-member': '#/routes',
  'landing-member': '#/',
  'detail-member': '#/routes/1',
  'guide-member': '#/guide',
  'guide-entry-member': '#/guide/9',
  bookmarks: '#/bookmarks',
  profile: '#/profile',
  saved: '#/saved',
  contribute: '#/contribute',
  contributions: '#/contributions',
};
const ADMIN_PAGES = {
  'admin-overview': { address: '#/admin' },
  'admin-overview-table': { address: '#/admin', press: 'Show as a table' },
  'admin-routes': { address: '#/admin/routes' },
  'admin-routes-all': { address: '#/admin/routes?status=all' },
  'admin-routes-edit': { address: '#/admin/routes', press: 'Edit' },
  'admin-routes-remove': { address: '#/admin/routes', press: 'Remove' },
  'admin-reports': { address: '#/admin/reports' },
  'admin-reports-flag': { address: '#/admin/reports', press: 'Flag as inaccurate' },
  'admin-reports-empty': { address: '#/admin/reports?flagged=true' },
  'admin-guide': { address: '#/admin/guide' },
  'admin-guide-add': { address: '#/admin/guide', press: 'Add an entry' },
};

async function takeScreenshot(page, name, address, project, press) {
  await page.goto(address);
  await page.waitForLoadState('networkidle');
  // Scrolling through the page starts everything that waits until it is seen.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((resolve) => { setTimeout(resolve, 80); });
    }
    window.scrollTo(0, 0);
  });
  if (press) await page.getByText(press, { exact: true }).first().click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `screenshots/${project}/${name}.png`, fullPage: true });
}

for (const [name, address] of Object.entries(PUBLIC_PAGES)) {
  test(`screenshot of ${name}`, async ({ page }, { project }) => {
    await takeScreenshot(page, name, address, project.name);
  });
}

for (const [name, address] of Object.entries(MEMBER_PAGES)) {
  test(`screenshot of ${name}`, async ({ page }, { project }) => {
    await logInAs(page);
    await takeScreenshot(page, name, address, project.name);
  });
}

test('screenshot of admins-only', async ({ page }, { project }) => {
  await logInAs(page);
  await takeScreenshot(page, 'admins-only', '#/admin', project.name);
});

for (const [name, { address, press }] of Object.entries(ADMIN_PAGES)) {
  test(`screenshot of ${name}`, async ({ page }, { project }) => {
    await logInAsAdmin(page);
    await takeScreenshot(page, name, address, project.name, press);
  });
}
