import { defineConfig, devices } from '@playwright/test';

const port = 4340;

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: true,
  retries: 0,
  reporter: process.env.CI ? 'github' : 'list',
  // German is the default language; the browser locale is Austrian German like in a Viennese classroom.
  use: { baseURL: `http://localhost:${port}/edu-playground/`, locale: 'de-AT' },
  webServer: {
    command: 'pnpm build && node tests/serve.mjs',
    url: `http://localhost:${port}/edu-playground/`,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1360, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
});
