import { createCommuter, expect, logInAs, test } from './helpers.js';

test('a new commuter can register and is logged in', async ({ page }) => {
  await page.goto('#/register');
  await page.getByLabel('Your name').fill('Kojo Asante');
  await page.getByLabel('Email').fill(`kojo-${crypto.randomUUID()}@example.com`);
  await page.getByLabel('Password', { exact: true }).fill('waakye-at-seven');
  await page.getByLabel('Home area').fill('Dansoman');
  await page.getByRole('main').getByRole('button', { name: 'Create account' }).click();

  await expect(page.getByRole('heading', { name: 'Find a route' })).toBeVisible();
  await page.goto('#/profile');
  await expect(page.getByText('Kojo Asante')).toBeVisible();
  await expect(page.getByText('Dansoman')).toBeVisible();
});

test('registering shows what is wrong before anything is sent', async ({ page }) => {
  let requestsSent = 0;
  page.on('request', (request) => { if (request.url().includes('/auth/register')) requestsSent += 1; });

  await page.goto('#/register');
  await page.getByLabel('Email').fill('not-an-email');
  await page.getByLabel('Password', { exact: true }).fill('short');
  await page.getByRole('main').getByRole('button', { name: 'Create account' }).click();

  await expect(page.getByText('Enter your name.')).toBeVisible();
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await expect(page.getByText('Use at least 8 characters.')).toBeVisible();
  await expect(page.getByLabel('Your name')).toBeFocused();
  expect(requestsSent).toBe(0);

  await page.getByLabel('Your name').fill('Kojo');
  await expect(page.getByText('Enter your name.')).toBeHidden();
});

test('an email that already has an account is refused', async ({ page }) => {
  await page.goto('#/register');
  await page.getByLabel('Your name').fill('Someone Else');
  await page.getByLabel('Email').fill('testuser@example.com');
  await page.getByLabel('Password', { exact: true }).fill('long-enough');
  await page.getByRole('main').getByRole('button', { name: 'Create account' }).click();
  await expect(page.locator('form')).toContainText(/already/i);
});

test('logging in goes to the page that was asked for', async ({ page }) => {
  await page.goto('#/saved');
  await expect(page.getByText('Log in to open that page.')).toBeVisible();

  await page.getByLabel('Email').fill('testuser@example.com');
  await page.getByLabel('Password', { exact: true }).fill('password123');
  await page.getByRole('main').getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { name: 'My saved routes' })).toBeVisible();
});

test('a wrong password is refused and the password can be shown', async ({ page }) => {
  await page.goto('#/login');
  await page.getByLabel('Email').fill('testuser@example.com');
  const password = page.getByLabel('Password', { exact: true });
  await password.fill('wrong-password');
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(password).toHaveAttribute('type', 'text');

  await page.getByRole('main').getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('alert')).not.toBeEmpty();
  await expect(page).toHaveURL(/#\/login/);
});

test('a login link cannot send people to another site', async ({ page }) => {
  await page.goto('#/login?next=https://example.com');
  await page.getByLabel('Email').fill('testuser@example.com');
  await page.getByLabel('Password', { exact: true }).fill('password123');
  await page.getByRole('main').getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/localhost:5600.*#\/routes$/);
});

function tokenEndingAt(seconds) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'HS256' })}.${encode({ sub: 1, exp: Math.floor(seconds) })}.not-a-real-signature`;
}

for (const [name, hoursLeft] of [['ran out while the site was closed', -1], ['is refused by the API', 1]]) {
  test(`a session that ${name} goes to login with a reason`, async ({ page }) => {
    await page.addInitScript((token) => localStorage.setItem('routewise-session', JSON.stringify({
      token,
      user: { id: 1, email: 'old@example.com', role: 'commuter', fullName: 'Old', homeArea: null, workArea: null },
    })), tokenEndingAt(Date.now() / 1000 + hoursLeft * 3600));
    await page.goto('#/profile');
    await expect(page.getByText('Your session has ended. Log in again.')).toBeVisible();
  });
}

test('someone already logged in does not see the login page', async ({ page }) => {
  await logInAs(page);
  await page.goto('#/login');
  await expect(page.getByRole('heading', { name: 'Find a route' })).toBeVisible();
});

test('a commuter can edit the profile and clear a place', async ({ page }) => {
  await createCommuter(page);
  await page.goto('#/profile');
  await page.getByRole('button', { name: 'Edit profile' }).click();
  await page.getByLabel('Your name').fill('Ama Owusu');
  await page.getByLabel('Home area').fill('');
  await page.getByLabel('Work or campus area').fill('Legon');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Changes saved.')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Ama Owusu')).toBeVisible();
  await expect(page.getByText('Legon')).toBeVisible();
  await expect(page.getByText('Not set')).toBeVisible();
});

test('logging out removes the session', async ({ page, viewport }) => {
  await logInAs(page);
  await page.goto('#/saved');
  if (viewport.width < 1040) await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('heading', { name: /Know the fare/ })).toBeVisible();
  await page.goto('#/saved');
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
});
