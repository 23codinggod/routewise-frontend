import { defineConfig, devices } from '@playwright/test';

// Not 5500: editors such as VS Code serve there too, and add their own script to the page.
const PORT = '5600';
const SITE = `http://localhost:${PORT}/routewise-frontend/`;
const DEVICES = {
  // Every browser on an iPhone uses WebKit, Chrome included.
  iphone: devices['iPhone 13'],
  pixel: devices['Pixel 7'],
  tablet: { viewport: { width: 820, height: 1180 }, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 } },
};

export default defineConfig({
  testDir: 'tests',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  workers: 3,
  reporter: 'list',
  // Playwright cannot hold back or replace a request that passes through a service worker.
  use: { baseURL: SITE, trace: 'retain-on-failure', serviceWorkers: 'block' },
  projects: [
    { name: 'files', testMatch: '*.unit.js' },
    ...Object.entries(DEVICES).flatMap(([name, device]) =>
      ['light', 'dark'].map((colorScheme) => ({
        name: `${name}-${colorScheme}`,
        use: { ...device, colorScheme },
      }))),
  ],
  webServer: [
    // Never reused: a server someone already started could be on the main database.
    {
      command: 'node tests/start-backend.js',
      url: 'http://localhost:3000/api/health',
      reuseExistingServer: false,
      timeout: 120_000,
    },
    { command: 'npm start', url: SITE, env: { PORT }, reuseExistingServer: false },
  ],
});
