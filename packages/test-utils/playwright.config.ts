import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

// Self-test of the accessibility checks: small pages with known problems must be caught.
export default defineConfig({
  testDir: 'tests',
  forbidOnly: true,
  retries: 0,
  reporter: process.env.CI ? 'github' : 'list',
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'] },
      metadata: { accessibilityStatement: fileURLToPath(new URL('tests/fixtures/statement.md', import.meta.url)) },
    },
  ],
});
