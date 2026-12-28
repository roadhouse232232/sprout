import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { ...devices['iPhone 13'], trace: 'retain-on-failure' },
  projects: [{ name: 'iphone-webkit' }],
});
