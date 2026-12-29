import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { type BrowserContextOptions, devices, webkit } from '@playwright/test';

/**
 * A browser profile stored on disk, like a real phone. Playwright's default private
 * context loses cache contents on reload, so storage tests must use this.
 */
export async function createPhone(options: Pick<BrowserContextOptions, 'timezoneId'> = {}) {
  const profile = await mkdtemp(join(tmpdir(), 'sprout-e2e-'));
  const { defaultBrowserType: _, ...phone } = devices['iPhone 13'];
  return {
    /** Opens the app, optionally with the phone's clock fixed at a given moment. */
    async open(now?: string) {
      const context = await webkit.launchPersistentContext(profile, { ...phone, ...options });
      if (now) await context.clock.setFixedTime(new Date(now));
      return { page: context.pages()[0] ?? (await context.newPage()), close: () => context.close() };
    },
    remove: () => rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }),
  };
}
