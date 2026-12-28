import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { devices, webkit } from '@playwright/test';

/**
 * A browser profile stored on disk, like a real phone. Playwright's default private
 * context loses cache contents on reload, so storage tests must use this.
 */
export async function createPhone() {
  const profile = await mkdtemp(join(tmpdir(), 'sprout-e2e-'));
  const { defaultBrowserType: _, ...phone } = devices['iPhone 13'];
  return {
    async open() {
      const context = await webkit.launchPersistentContext(profile, phone);
      return { page: context.pages()[0] ?? (await context.newPage()), close: () => context.close() };
    },
    remove: () => rm(profile, { recursive: true, force: true }),
  };
}
