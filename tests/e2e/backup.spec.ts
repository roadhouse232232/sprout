import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { startPagesServer } from './pagesServer.ts';
import { createPhone } from './phone.ts';
import { everything, putRow, saveSetting, tables } from './storage.ts';

const lesson = JSON.parse(readFileSync('content/lessons/business/biz-anchoring-001.json', 'utf8'));
let site: Awaited<ReturnType<typeof startPagesServer>>;
let phone: Awaited<ReturnType<typeof createPhone>>;
test.beforeEach(async () => {
  site = await startPagesServer();
  phone = await createPhone({ timezoneId: 'America/New_York' });
});
test.afterEach(async () => {
  await site.stop();
  await phone.remove();
});

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const go = (page: Page, path: string) => page.goto(`${site.appUrl}#${path}`);
const lastBackup = 'lastBackupAt';

/** Stands in for the iPhone share sheet and keeps what was shared. */
async function fakeShareSheet(page: Page, answer: 'save' | 'cancel' = 'save') {
  await page.addInitScript((choice) => {
    const shared = ((window as any).shared = [] as { name: string; text: string }[]);
    navigator.canShare = () => true;
    navigator.share = async (data) => {
      if (!navigator.userActivation?.isActive) throw new DOMException('no tap', 'NotAllowedError');
      if (choice === 'cancel') throw new DOMException('cancelled', 'AbortError');
      const file = data!.files![0]!;
      shared.push({ name: file.name, text: await file.text() });
    };
  }, answer);
}
const shared = (page: Page): Promise<{ name: string; text: string }[]> => page.evaluate(() => (window as any).shared);

/** Real progress: a finished lesson, a saved card, two answers and a setting. */
async function makeProgress(page: Page) {
  await go(page, `/lesson/${lesson.id}?card=c4`);
  await button(page, 'Save card').tap();
  await go(page, '/learn');
  await go(page, `/lesson/${lesson.id}?card=c12`);
  await button(page, 'Finish').tap();
  await expect(page.getByText('Done')).toBeVisible();
  await saveSetting(page, 'reviewLimit', 12);
  await putRow(page, 'gameState', { gameId: 'grid-recall', level: 4, bestScore: 180 });
  await putRow(page, 'gameRounds', { gameId: 'grid-recall', score: 180, accuracy: 0.8, level: 4, playedAt: 1 });
  await go(page, '/review');
  await page.getByRole('link', { name: 'Start review' }).tap();
  for (let i = 0; i < 2; i++) {
    await page.locator('.choice').first().tap();
    await button(page, 'Next').tap();
  }
  await button(page, 'Close review').tap();
}
async function backUp(page: Page) {
  await go(page, '/settings');
  await button(page, 'Back up now').tap();
  await expect(page.getByText('Backup made.')).toBeVisible();
  return (await shared(page)).at(-1)!;
}
const choose = (page: Page, text: string, name = 'backup.json') =>
  page.getByLabel('Backup file').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });

test('back up, reset, restore gives back identical data', async () => {
  const { page, close } = await phone.open('2027-01-10T09:00:00-05:00');
  await fakeShareSheet(page);
  // Another app at the same web address, which Reset must not touch.
  await page.goto(site.otherAppUrl);
  await page.evaluate(async () => {
    localStorage.setItem('other-app', 'keep me');
    await (await caches.open('other-app-cache')).put('/other-app/data', new Response('keep me'));
    await new Promise<void>((resolve) => {
      const open = indexedDB.open('other-app-db', 1);
      open.onupgradeneeded = () => open.result.createObjectStore('things').put('keep me', 'x');
      open.onsuccess = () => (open.result.close(), resolve());
    });
  });
  await makeProgress(page);
  const file = await backUp(page);
  expect(file.name).toBe('sprout-backup-2027-01-10.json');
  const before = await everything(page);
  for (const table of tables) expect(before[table]!.length, table).toBeGreaterThan(0);

  await button(page, 'Reset Sprout').tap();
  await button(page, 'Cancel').tap();
  expect(await everything(page)).toEqual(before);
  await button(page, 'Reset Sprout').tap();
  await button(page, 'Erase').tap();
  await expect(page.getByText('Sprout is reset.')).toBeVisible();
  for (const [table, left] of Object.entries(await everything(page))) expect(left, table).toEqual([]);
  expect(
    await page.evaluate(async () => [
      localStorage.getItem('other-app'),
      await (await caches.match('/other-app/data'))?.text(),
      await new Promise((resolve) => {
        const open = indexedDB.open('other-app-db');
        open.onsuccess = () => {
          const get = open.result.transaction('things').objectStore('things').get('x');
          get.onsuccess = () => (open.result.close(), resolve(get.result));
        };
      }),
    ]),
  ).toEqual(['keep me', 'keep me', 'keep me']);

  await choose(page, file.text);
  const dialog = page.getByRole('dialog', { name: 'Replace your progress?' });
  await expect(dialog).toContainText('January 10, 2027');
  await expect(dialog.getByRole('row', { name: 'Lessons finished 0 1' })).toBeVisible();
  await expect(dialog.getByRole('row', { name: 'Review answers 0 2' })).toBeVisible();
  await button(page, 'Replace').tap();
  await expect(page.getByText('Your backup is restored.')).toBeVisible();
  expect(await everything(page)).toEqual(before);

  // The restored progress works: the review carries on where it stopped.
  await go(page, '/review');
  await page.getByRole('link', { name: 'Start review' }).tap();
  await page.locator('.choice').first().tap();
  await expect.poll(async () => (await everything(page)).reviewLog!.length).toBe(3);
  await close();
});

test('a backup made before there were games can still be restored', async () => {
  const { page, close } = await phone.open('2027-01-10T09:00:00-05:00');
  await makeProgress(page);
  await go(page, '/settings');
  const old = readFileSync('src/db/fixtures/backup-format-1.json', 'utf8');
  await choose(page, old);
  await expect(page.getByRole('dialog').getByRole('row', { name: 'Game rounds 1 0' })).toBeVisible();
  await button(page, 'Replace').tap();
  await expect(page.getByText('Your backup is restored.')).toBeVisible();
  const { settings, ...restored } = await everything(page);
  const { settings: _, ...expected } = JSON.parse(old).data;
  expect(restored).toEqual({ ...expected, gameState: [], gameRounds: [] });
  expect(settings!.map((item) => item.key)).toEqual([lastBackup]);
  await close();
});

test('damaged, wrong and cancelled files change nothing', async () => {
  const { page, close } = await phone.open('2027-01-10T09:00:00-05:00');
  await fakeShareSheet(page);
  await makeProgress(page);
  const { text } = await backUp(page);
  const before = await everything(page);

  const edited = JSON.parse(text);
  edited.data.lessonProgress = [];
  const newer = { ...JSON.parse(text), format: 99 };
  for (const [file, message] of [
    [text.slice(0, text.length / 2), 'damaged'],
    [JSON.stringify(edited), 'damaged'],
    [JSON.stringify(newer), 'newer version'],
    ['{"notes":[1,2,3]}', 'isn’t a Sprout backup'],
    ['\u0000\u0001 a photo', 'isn’t a Sprout backup'],
    ['', 'isn’t a Sprout backup'],
  ] as const) {
    await choose(page, file);
    await expect(page.locator('.failed')).toContainText(message);
    await expect(page.locator('.failed')).toContainText('Nothing was changed.');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await everything(page)).toEqual(before);
  }

  await choose(page, text);
  await button(page, 'Cancel').tap();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await everything(page)).toEqual(before);
  await close();
});

test('a restore that fails partway through puts everything back', async () => {
  const { page, close } = await phone.open('2027-01-10T09:00:00-05:00');
  await fakeShareSheet(page);
  await makeProgress(page);
  const file = JSON.parse((await backUp(page)).text);
  const before = await everything(page);
  // Passes every check, but the last table can't be saved because one key appears twice.
  file.data.lessonProgress = [];
  file.data.settings = [file.data.settings[0], file.data.settings[0]];
  file.checksum = createHash('sha256').update(JSON.stringify(file.data)).digest('hex');
  await choose(page, JSON.stringify(file));
  await button(page, 'Replace').tap();
  await expect(page.getByText('The backup couldn’t be restored. Nothing was changed.')).toBeVisible();
  expect(await everything(page)).toEqual(before);
  await close();
});

test('cancelling the share sheet does not count as a backup', async () => {
  const { page, close } = await phone.open('2027-01-10T09:00:00-05:00');
  await fakeShareSheet(page, 'cancel');
  await makeProgress(page);
  await go(page, '/settings');
  await button(page, 'Back up now').tap();
  await expect(button(page, 'Back up now')).toBeEnabled();
  await expect(page.getByText('No backup yet')).toBeVisible();
  expect((await everything(page)).settings!.map((item) => item.key)).not.toContain(lastBackup);
  await close();
});

test('without a share sheet, the backup is downloaded', async () => {
  const { page, close } = await phone.open('2027-01-10T09:00:00-05:00');
  await page.addInitScript(() => {
    navigator.canShare = () => false;
  });
  await makeProgress(page);
  await go(page, '/settings');
  const [download] = await Promise.all([page.waitForEvent('download'), button(page, 'Back up now').tap()]);
  expect(download.suggestedFilename()).toBe('sprout-backup-2027-01-10.json');
  expect(JSON.parse(readFileSync(await download.path(), 'utf8')).data.lessonProgress).toHaveLength(1);
  await close();
});

test('Today reminds quietly, only when there is something new to back up', async () => {
  const visit = async (now: string, check: (page: Page) => Promise<void>) => {
    const { page, close } = await phone.open(now);
    await fakeShareSheet(page);
    await go(page, '/today');
    await expect(page.getByText('Nothing planned yet')).toBeVisible();
    await check(page);
    await close();
  };
  const reminder = (page: Page) => page.locator('.reminder');
  await visit('2027-01-10T09:00:00-05:00', async (page) => {
    await expect(reminder(page)).toHaveCount(0);
    await makeProgress(page);
    await go(page, '/today');
    await expect(reminder(page)).toContainText('isn’t backed up yet');
    await reminder(page).getByRole('link').tap();
    await button(page, 'Back up now').tap();
    await expect(page.getByText('Last backup: January 10, 2027')).toBeVisible();
    await page.getByRole('link', { name: 'Today' }).first().tap();
    await expect(page.getByText('Nothing planned yet')).toBeVisible();
    await expect(reminder(page)).toHaveCount(0);
  });
  // Old backup, but nothing new since.
  await visit('2027-01-30T09:00:00-05:00', async (page) => {
    await page.waitForTimeout(300);
    await expect(reminder(page)).toHaveCount(0);
    await go(page, '/review');
    await page.getByRole('link', { name: 'Start review' }).tap();
    await page.locator('.choice').first().tap();
    await expect(page.getByRole('status')).not.toBeEmpty();
    await expect.poll(async () => (await everything(page)).reviewLog!.length).toBe(3);
    await go(page, '/today');
    await expect(reminder(page)).toContainText('new progress since your last backup');
  });
});

// Verdana is wider than the iPhone's font, and about as wide as the one on GitHub's test machines.
for (const [size, font] of [[17, ''], [34, ''], [34, 'Verdana']] as const) {
  test(`Settings and its questions fit a 375px screen with ${size}px text ${font}`.trim(), async () => {
    const { page, close } = await phone.open('2027-01-10T09:00:00-05:00');
    await fakeShareSheet(page);
    await page.setViewportSize({ width: 375, height: 667 });
    await makeProgress(page);
    const problems = async () => {
      await page.evaluate(
        ([px, wide]) => {
          const { style } = document.documentElement;
          style.setProperty('font-size', `${px}px`);
          if (wide) for (const name of ['--font-display', '--font-body']) style.setProperty(name, wide);
        },
        [size, font] as const,
      );
      return page.evaluate(() =>
        [...document.querySelectorAll('main *:not([hidden])')].flatMap((el) => {
          const box = el.getBoundingClientRect();
          if (!box.width) return [];
          const name = `${el.tagName}.${el.getAttribute('class')} ${el.textContent?.slice(0, 20)}`;
          const outside = box.right > innerWidth + 1 || box.left < -1;
          const small = el.matches('button, a') && Math.min(box.width, box.height) < 44;
          // The title row lets its icon button reach 10px into the margin on purpose.
          const cutOff = !el.matches('.screen-title') && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1;
          return outside || small || cutOff ? [name] : [];
        }),
      );
    };
    await go(page, '/today');
    await expect(page.locator('.reminder')).toBeVisible();
    expect(await problems()).toEqual([]);
    const { text } = await backUp(page);
    expect(await problems()).toEqual([]);
    await choose(page, text);
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Replace your progress?' })).toBeInViewport();
    expect(await problems()).toEqual([]);
    await button(page, 'Cancel').tap();
    await button(page, 'Reset Sprout').tap();
    expect(await problems()).toEqual([]);
    await close();
  });
}
