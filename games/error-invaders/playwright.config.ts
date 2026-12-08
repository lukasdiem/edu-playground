import { defineConfig, devices } from '@playwright/test';

const port = 4330;

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: true,
  retries: 0,
  reporter: process.env.CI ? 'github' : 'list',
  // German is the default language; the browser locale is Austrian German like in a Viennese classroom.
  use: { baseURL: `http://localhost:${port}/`, locale: 'de-AT' },
  webServer: {
    command: 'pnpm build && pnpm preview',
    url: `http://localhost:${port}/`,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1360, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
});
