import { expect, type Page, test } from '@playwright/test';
import { startPagesServer } from './pagesServer.ts';
import { createPhone } from './phone.ts';

let site: Awaited<ReturnType<typeof startPagesServer>>;
let phone: Awaited<ReturnType<typeof createPhone>>;

test.beforeEach(async () => {
  site = await startPagesServer();
  phone = await createPhone();
});
test.afterEach(async () => {
  await site.stop();
  await phone.remove();
});

const tabNames = ['Today', 'Learn', 'Review', 'Play'];

async function waitForOfflineReady(page: Page) {
  // Fails fast with a clear message if setup never starts.
  await expect
    .poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())), { message: 'offline setup never started' })
    .toBe(true);
  return page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    const worker = registration.active!;
    if (worker.state !== 'activated') {
      await new Promise<void>((resolve) =>
        worker.addEventListener('statechange', () => worker.state === 'activated' && resolve()),
      );
    }
    return registration.scope;
  });
}

test('every tab opens and survives a refresh', async ({ page }) => {
  await page.goto(site.appUrl);
  for (const name of tabNames) {
    await page.getByRole('link', { name, exact: true }).tap();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    const response = await page.reload();
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page');
  }
});

test('opens with no server after the app is fully closed', async () => {
  const firstLaunch = await phone.open();
  await firstLaunch.page.goto(site.appUrl);
  expect(await waitForOfflineReady(firstLaunch.page)).toBe(site.appUrl);
  await firstLaunch.close();

  await site.stop();
  await expect(fetch(site.appUrl)).rejects.toThrow();

  const { page, close } = await phone.open();
  await page.goto(site.appUrl);
  for (const name of tabNames) {
    await page.getByRole('link', { name, exact: true }).tap();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  }
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Play' })).toBeVisible();
  await close();
});

test('cache cleanup leaves other apps alone', async () => {
  const { page, close } = await phone.open();
  await page.goto(site.otherAppUrl);
  await page.evaluate(async () => {
    for (const name of ['dummy-cache', 'sprout-outdated']) {
      const cache = await caches.open(name);
      await cache.put('/other-app/data', new Response('keep me'));
    }
  });

  await page.goto(site.appUrl);
  await waitForOfflineReady(page);

  const names = await page.evaluate(() => caches.keys());
  expect(names).toContain('dummy-cache');
  expect(names).not.toContain('sprout-outdated');
  expect(names.filter((name) => name !== 'dummy-cache')).toEqual([
    expect.stringMatching(/^sprout-/),
  ]);
  const kept = await page.evaluate(async () =>
    (await (await caches.open('dummy-cache')).match('/other-app/data'))?.text(),
  );
  expect(kept).toBe('keep me');
  await close();
});

test('can be installed, and only requests its own files', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (request) => {
    if (!request.url().startsWith(site.appUrl)) outside.push(request.url());
  });
  await page.goto(site.appUrl);
  await waitForOfflineReady(page);

  const manifestUrl = await page.locator('link[rel=manifest]').evaluate((el: HTMLLinkElement) => el.href);
  const manifest = await (await page.request.get(manifestUrl)).json();
  expect(manifest).toMatchObject({ display: 'standalone', start_url: site.base, scope: site.base });

  const touchIcon = await page
    .locator('link[rel=apple-touch-icon]')
    .evaluate((el: HTMLLinkElement) => el.href);
  const icons = manifest.icons.map((icon: { src: string }) => new URL(icon.src, manifestUrl).href);
  for (const url of [touchIcon, ...icons]) {
    expect((await page.request.get(url)).status(), url).toBe(200);
  }
  expect(outside).toEqual([]);
  expect(site.requests.filter((path) => !path.startsWith(site.base))).toEqual([]);
});

test('fits a 375px screen with tap targets of at least 44px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto(site.appUrl);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  for (const link of await page.getByRole('link').all()) {
    const box = await link.boundingBox();
    expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44);
  }
});
