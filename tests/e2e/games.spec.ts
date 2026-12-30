import { expect, type Page, test } from '@playwright/test';
import { startPagesServer } from './pagesServer.ts';
import { createPhone } from './phone.ts';
import { putRow, rows } from './storage.ts';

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

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const go = (page: Page, path: string) => page.goto(`${site.appUrl}#${path}`);
const level = (page: Page) => page.locator('.game-status span').first();
const lit = (page: Page) => page.locator('.grid-tile[data-state="lit"]');
const timeLeft = (page: Page) => page.getByRole('progressbar').getAttribute('aria-valuetext');

/** Waits for a pattern, remembers it, and waits for it to go dark. */
async function watchPattern(page: Page): Promise<number[]> {
  await expect(lit(page).first()).toBeVisible({ timeout: 8000 });
  const pattern = await page
    .locator('.grid-tile')
    .evaluateAll((tiles) => tiles.flatMap((tile, i) => ((tile as HTMLElement).dataset.state === 'lit' ? [i] : [])));
  await expect(page.getByText(`Tap the ${pattern.length} tiles`)).toBeVisible();
  await expect(lit(page)).toHaveCount(0);
  return pattern;
}
const tap = (page: Page, tile: number) => page.locator('.grid-tile').nth(tile).tap();
async function answer(page: Page, right: boolean) {
  const pattern = await watchPattern(page);
  if (right) {
    for (const tile of pattern) await tap(page, tile);
    await expect(page.getByText('Right', { exact: true })).toBeVisible();
  } else {
    await tap(page, [0, 1, 2, 3, 4, 5, 6, 7, 8].find((tile) => !pattern.includes(tile))!);
    await expect(page.getByText('Not that one')).toBeVisible();
    await expect(page.locator('.grid-tile[data-state="missed"]')).toHaveCount(pattern.length);
  }
}
/** Stands in for the person leaving the app, or coming back. */
const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((value) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (value ? 'hidden' : 'visible') });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);

test('a full round offline: how-to, levels, results, and a saved score', async () => {
  test.slow();
  const first = await phone.open();
  await first.page.goto(site.appUrl);
  await first.page.evaluate(() => navigator.serviceWorker.ready.then(() => {}));
  await first.close();
  await site.stop();

  const { page, close } = await phone.open();
  await page.clock.install();
  await go(page, '/play');
  await expect(page.getByText('Not played yet')).toHaveCount(8);
  await page.getByRole('link', { name: 'Grid Recall' }).tap();
  await expect(page.getByRole('heading', { name: 'How to play' })).toBeVisible();
  await button(page, 'Start').tap();
  await expect(page.locator('.countdown')).toHaveText('3');

  for (let i = 0; i < 3; i++) {
    await expect(level(page)).toHaveText('Level 1');
    await answer(page, true);
  }
  await expect(level(page)).toHaveText('Level 2');
  await answer(page, false);
  await expect(level(page)).toHaveText('Level 1');

  // Time runs out in the middle of a puzzle, which can still be finished.
  const pattern = await watchPattern(page);
  await page.clock.runFor(75_000);
  expect(await timeLeft(page)).toBe('0 seconds left');
  await expect(page.getByText('Tap the 3 tiles')).toBeVisible();
  for (const tile of pattern) await tap(page, tile);
  await expect(page.locator('.game-score')).toHaveText('40 points');
  await expect(page.locator('.game-results')).toContainText('80%');
  await expect.poll(() => rows(page, 'gameState')).toEqual([{ gameId: 'grid-recall', level: 1, bestScore: 40 }]);
  expect(await rows(page, 'gameRounds')).toEqual([
    { id: 1, gameId: 'grid-recall', score: 40, accuracy: 0.8, level: 1, playedAt: expect.any(Number) },
  ]);

  // The next round needs no how-to. A worse score keeps the best one.
  await button(page, 'Play again').tap();
  await expect(page.locator('.countdown')).toBeVisible();
  const second = await watchPattern(page);
  await page.clock.runFor(75_000);
  await tap(page, [0, 1, 2, 3].find((tile) => !second.includes(tile))!);
  await expect(page.locator('.game-score')).toHaveText('0 points');
  await expect(page.locator('.game-results')).toContainText('Best score40');
  await button(page, 'Finish').tap();
  await expect(page.getByText('Level 1 · Best score 40')).toBeVisible();
  expect(await rows(page, 'gameRounds')).toHaveLength(2);
  await close();
});

test('a round starts at the saved level and can beat the best score', async () => {
  const { page, close } = await phone.open();
  await page.clock.install();
  await go(page, '/play');
  await expect(page.getByText('Not played yet')).toHaveCount(8);
  await putRow(page, 'gameState', { gameId: 'grid-recall', level: 7, bestScore: 60 });
  await page.reload();
  await page.getByText('Level 7 · Best score 60').tap();
  const pattern = await watchPattern(page);
  expect(pattern).toHaveLength(7);
  await expect(page.locator('.grid-tile')).toHaveCount(25);
  await page.clock.runFor(75_000);
  for (const tile of pattern) await tap(page, tile);
  await expect(page.locator('.game-results')).toContainText('70, a new best');
  await close();
});

test('leaving the app pauses the game, and coming back does not restart it', async () => {
  const { page, close } = await phone.open();
  await page.clock.install();
  await go(page, '/play/grid-recall');
  await button(page, 'Start').tap();
  // During the countdown.
  await setHidden(page, true);
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await setHidden(page, false);
  await page.waitForTimeout(300);
  await button(page, 'Resume').tap();

  // While tiles are lit: they must not stay visible.
  await expect(lit(page).first()).toBeVisible({ timeout: 8000 });
  const before = await timeLeft(page);
  await setHidden(page, true);
  await expect(page.locator('.grid-tile')).toHaveCount(0);
  await page.clock.runFor(60_000);
  await setHidden(page, false);
  await page.clock.runFor(10_000);
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  expect(await timeLeft(page)).toBe(before);

  // Resuming counts down, then shows a new puzzle at the same level. No miss is counted.
  await button(page, 'Resume').tap();
  await expect(page.locator('.countdown')).toBeVisible();
  await answer(page, true);
  await expect(page.locator('.game-status')).toHaveText('Level 110 points');

  // Even if the phone froze the app without warning, the time away doesn't count.
  const seconds = parseInt((await timeLeft(page))!);
  await page.clock.fastForward(60_000);
  await page.waitForTimeout(300);
  expect(parseInt((await timeLeft(page))!)).toBeGreaterThan(seconds - 5);

  await button(page, 'Pause').tap();
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  // Closing is one tap, and an unfinished round isn't saved.
  await button(page, 'Close game').tap();
  await expect(page.getByText('Not played yet')).toHaveCount(8);
  expect(await rows(page, 'gameRounds')).toEqual([]);
  await close();
});

test('a phone with Phase 3 progress keeps it and gains games', async () => {
  const { page, close } = await phone.open();
  await page.goto(site.otherAppUrl);
  const old: Record<string, any> = {
    lessonProgress: { lessonId: 'biz-anchoring-001', status: 'done', lastCardId: 'c12', startedAt: 1, completedAt: 2 },
    savedCards: { lessonId: 'biz-anchoring-001', cardId: 'c4', savedAt: 3 },
    reviewLog: { id: 1, questionId: 'biz-anchoring-001-q1', rating: 'good', answeredAt: 4, day: '2027-01-10' },
    settings: { key: 'lastBackupAt', value: 5 },
  };
  // Exactly the tables the Phase 3 release used. Dexie saves version 2 as 20.
  await page.evaluate(
    (data) =>
      new Promise<void>((resolve) => {
        const open = indexedDB.open('sprout-db', 20);
        open.onupgradeneeded = () => {
          const make = (name: string, keyPath: string | string[], indexes: string[], autoIncrement = false) => {
            const store = open.result.createObjectStore(name, { keyPath, autoIncrement });
            for (const index of indexes) store.createIndex(index, index);
            if (data[name]) store.put(data[name]);
          };
          make('lessonProgress', 'lessonId', []);
          make('savedCards', ['lessonId', 'cardId'], ['savedAt']);
          make('reviewCards', 'questionId', ['dueDay']);
          make('reviewLog', 'id', ['questionId', 'day'], true);
          make('settings', 'key', []);
        };
        open.onsuccess = () => (open.result.close(), resolve());
      }),
    old,
  );
  await go(page, '/play');
  await expect(page.getByText('Not played yet')).toHaveCount(8);
  for (const [table, row] of Object.entries(old)) expect(await rows(page, table), table).toEqual([row]);
  expect(await rows(page, 'gameState')).toEqual([]);
  await close();
});

// Verdana is wider than the iPhone's font, and about as wide as the one on GitHub's test machines.
for (const [size, font] of [[17, ''], [34, ''], [34, 'Verdana']] as const) {
  test(`games fit a 375px screen with ${size}px text ${font}`.trim(), async () => {
    const { page, close } = await phone.open();
    await page.clock.install();
    await page.setViewportSize({ width: 375, height: 667 });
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
        [...document.querySelectorAll('main *')].flatMap((el) => {
          const box = el.getBoundingClientRect();
          if (!box.width) return [];
          const outside = box.right > innerWidth + 1 || box.left < -1;
          const small = el.matches('button, a') && Math.min(box.width, box.height) < 44;
          // A board that scrolls would hide tiles.
          const hidden = el.matches('.grid-tile') && (box.bottom > document.querySelector('.stage')!.getBoundingClientRect().bottom + 1);
          return outside || small || hidden ? [`${el.tagName}.${el.getAttribute('class')} ${el.textContent?.slice(0, 20)}`] : [];
        }),
      );
    };
    await go(page, '/play');
    await expect(page.getByText('Not played yet')).toHaveCount(8);
    expect(await problems()).toEqual([]);
    await page.getByRole('link', { name: 'Grid Recall' }).tap();
    await expect(button(page, 'Start')).toBeVisible();
    expect(await problems()).toEqual([]);
    await putRow(page, 'gameState', { gameId: 'grid-recall', level: 12, bestScore: 2400 });
    await page.reload();
    await expect(page.locator('.countdown')).toBeVisible();
    expect(await problems()).toEqual([]);
    const pattern = await watchPattern(page);
    expect(pattern).toHaveLength(12);
    expect(await problems()).toEqual([]);
    await page.clock.runFor(75_000);
    for (const tile of pattern) await tap(page, tile);
    await expect(page.locator('.game-score')).toHaveText('120 points');
    expect(await problems()).toEqual([]);
    await close();
  });
}
