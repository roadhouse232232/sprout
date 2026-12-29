import { expect, type Page, test } from '@playwright/test';
import { startPagesServer } from './pagesServer.ts';
import { createPhone } from './phone.ts';
import { everything } from './storage.ts';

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

const release = (page: Page) => page.evaluate(() => document.documentElement.dataset.release ?? 'first');
const updateButton = (page: Page) => page.getByRole('button', { name: 'Update' });
const go = (page: Page, path: string) => page.goto(`${site.appUrl}#${path}`);

function publishSecondRelease() {
  site.publish((file, body) => {
    if (file === 'index.html') return body.replace('<html', '<html data-release="second"');
    // A new index.html gets a new revision in the service worker's file list.
    if (file === 'sw.js') return body.replace(/("?url"?:"index\.html","?revision"?:"|"?revision"?:")([^"]+)("(?=,"?url"?:"index\.html")|")/g, '$1second-$2$3');
    return body;
  });
}
const checkForUpdate = (page: Page) =>
  page.evaluate(async () => {
    const registration = (await navigator.serviceWorker.getRegistration())!;
    await registration.update();
  });
const waiting = (page: Page) =>
  expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting)).toBe(true);

test('an update waits through a lesson, installs on a tap, and keeps progress', async () => {
  const { page, close } = await phone.open();
  await go(page, '/today');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => {}));
  await page.reload();
  await expect(page.getByText('Nothing planned yet')).toBeVisible();
  await expect(updateButton(page)).toHaveCount(0);

  // The new version arrives in the middle of a lesson.
  await go(page, '/lesson/biz-anchoring-001?card=c12');
  await expect(page.getByRole('button', { name: 'Finish' })).toBeVisible();
  await page.evaluate(() => ((window as any).sameVisit = true));
  publishSecondRelease();
  await checkForUpdate(page);
  await waiting(page);
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as any).sameVisit)).toBe(true);
  expect(await release(page)).toBe('first');
  await expect(updateButton(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Finish' }).tap();
  await expect(page.getByText('Done')).toBeVisible();
  await expect.poll(async () => (await everything(page)).reviewCards!.length).toBe(3);
  const before = await everything(page);

  await page.getByRole('link', { name: 'Today' }).tap();
  await expect(page.getByText('Update available')).toBeVisible();
  await updateButton(page).tap();
  await expect.poll(() => release(page).catch(() => 'reloading')).toBe('second');
  await expect(page.getByText('Nothing planned yet')).toBeVisible();
  await expect(updateButton(page)).toHaveCount(0);
  expect(await everything(page)).toEqual(before);

  // The new version also opens offline.
  await site.stop();
  await page.reload();
  expect(await release(page)).toBe('second');
  await expect(page.getByText('Nothing planned yet')).toBeVisible();
  await close();
});
