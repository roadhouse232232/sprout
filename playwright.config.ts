import { defineConfig, devices } from '@playwright/test';

const galleryPort = 5199;

export default defineConfig({
  forbidOnly: !!process.env.CI,
  fullyParallel: true,
  reporter: 'list',
  use: { ...devices['iPhone 13'], trace: 'retain-on-failure' },
  projects: [
    // The built app in dist/, served the way GitHub Pages does.
    { name: 'app', testDir: 'tests/e2e' },
    // The development-only diagram gallery.
    { name: 'gallery', testDir: 'tests/gallery', use: { baseURL: `http://localhost:${galleryPort}/sprout/` } },
  ],
  webServer: {
    command: `npx vite --port ${galleryPort} --strictPort`,
    env: { BASE_PATH: '/sprout/' },
    url: `http://localhost:${galleryPort}/sprout/`,
  },
});
