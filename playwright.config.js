import { defineConfig } from '@playwright/test';

const SITE = 'http://localhost:5500/routewise-frontend/';
const SCREENS = {
  phone: { width: 390, height: 844 },
  tablet: { width: 820, height: 1180 },
  desktop: { width: 1440, height: 900 },
};

export default defineConfig({
  testDir: 'tests',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  workers: 3,
  reporter: 'list',
  use: { baseURL: SITE, trace: 'retain-on-failure' },
  projects: [
    { name: 'layout', testMatch: 'layout.unit.js' },
    ...Object.entries(SCREENS).flatMap(([screen, viewport]) =>
    ['light', 'dark'].map((colorScheme) => ({
      name: `${screen}-${colorScheme}`,
      use: { viewport, colorScheme, hasTouch: screen !== 'desktop' },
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
    { command: 'npm start', url: SITE, reuseExistingServer: true },
  ],
});
