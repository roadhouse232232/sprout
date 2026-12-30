import { expect, type Page, test } from '@playwright/test';
import * as balance from '../../src/games/balance/puzzle.ts';
import * as colorClash from '../../src/games/color-clash/puzzle.ts';
import * as lookBack from '../../src/games/look-back/puzzle.ts';
import * as makeTheNumber from '../../src/games/make-the-number/puzzle.ts';
import * as nextInLine from '../../src/games/next-in-line/puzzle.ts';
import * as oddOneOut from '../../src/games/odd-one-out/puzzle.ts';
import * as quickSums from '../../src/games/quick-sums/puzzle.ts';
import { startPagesServer } from './pagesServer.ts';
import { createPhone } from './phone.ts';
import { putRow, rows } from './storage.ts';

// Grid Recall and the shared round screen are tested in games.spec.ts.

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
const choice = (page: Page, place: number) => page.locator('.game-choice').nth(place);

interface Player {
  id: string;
  title: string;
  maxLevel: number;
  /** Answers the puzzle made from this level and seed. */
  play: (page: Page, level: number, seed: number, right: boolean) => Promise<void>;
  /** Shown after a miss. */
  miss: RegExp;
}

const players: Player[] = [
  {
    id: 'look-back',
    title: 'Look Back',
    maxLevel: lookBack.MAX_LEVEL,
    miss: /It was (the same|different)/,
    async play(page, level, seed, right) {
      const puzzle = lookBack.generate(level, seed);
      for (const [i, isSame] of lookBack.answers(puzzle).entries()) {
        await expect(page.getByText(`Symbol ${puzzle.back + i + 1} of ${puzzle.symbols.length}`)).toBeVisible();
        await expect(page.getByRole('img', { name: puzzle.symbols[puzzle.back + i]!, exact: true })).toBeVisible();
        await button(page, isSame === right ? 'Same' : 'Different').tap();
        if (!right) return;
      }
    },
  },
  {
    id: 'color-clash',
    title: 'Color Clash',
    maxLevel: colorClash.MAX_LEVEL,
    miss: /The ink was/,
    async play(page, level, seed, right) {
      const { choices, ink } = colorClash.generate(level, seed);
      await choice(page, choices.findIndex((color) => (color === ink) === right)).tap();
    },
  },
  {
    id: 'odd-one-out',
    title: 'Odd One Out',
    maxLevel: oddOneOut.MAX_LEVEL,
    miss: /Not that one/,
    async play(page, level, seed, right) {
      const { odd } = oddOneOut.generate(level, seed);
      await choice(page, right ? odd : odd ? 0 : 1).tap();
    },
  },
  {
    id: 'quick-sums',
    title: 'Quick Sums',
    maxLevel: quickSums.MAX_LEVEL,
    miss: /It’s \d+/,
    async play(page, level, seed, right) {
      const { answer } = quickSums.generate(level, seed);
      const digits = [...String(answer)];
      if (!right) digits[digits.length - 1] = String((Number(digits.at(-1)) + 1) % 10);
      // A wrong digit can be deleted as long as another one is still missing.
      if (digits.length > 1) {
        await button(page, '9').tap();
        await button(page, 'Delete').tap();
      }
      for (const digit of digits) await button(page, digit).tap();
    },
  },
  {
    id: 'make-the-number',
    title: 'Make the Number',
    maxLevel: makeTheNumber.MAX_LEVEL,
    miss: /One way:/,
    async play(page, level, seed, right) {
      const { numbers, solution } = makeTheNumber.generate(level, seed);
      if (!right) return button(page, 'Skip').tap();
      const tiles = page.locator('.make-tiles > *');
      const places = [...numbers.keys()];
      for (const [i, { a, op, b }] of solution.entries()) {
        // A result is already picked, so only tap the first number if it isn't.
        const first = tiles.nth(places.indexOf(a));
        if ((await first.getAttribute('aria-pressed')) !== 'true') await first.tap();
        await page.locator('.make-ops button', { hasText: op }).tap();
        await tiles.nth(places.indexOf(b)).tap();
        places[places.indexOf(b)] = numbers.length + i;
      }
    },
  },
  {
    id: 'next-in-line',
    title: 'Next in Line',
    maxLevel: nextInLine.MAX_LEVEL,
    miss: /Not that one/,
    async play(page, level, seed, right) {
      const puzzle = nextInLine.generate(level, seed);
      await choice(page, [0, 1, 2, 3].find((place) => nextInLine.check(puzzle, place) === right)!).tap();
    },
  },
  {
    id: 'balance',
    title: 'Balance',
    maxLevel: balance.MAX_LEVEL,
    miss: /Not that one/,
    async play(page, level, seed, right) {
      const { items, answer } = balance.generate(level, seed);
      await choice(page, items.findIndex((item) => (item === answer) === right)).tap();
    },
  },
];

/** Opens the app with random numbers written down, so the test knows which puzzle is on screen. */
async function openPhone() {
  const opened = await phone.open();
  await opened.page.addInitScript(() => {
    const random = Math.random;
    Math.random = () => ((window as any).lastRandom = random());
  });
  await opened.page.clock.install();
  return opened;
}
const seed = (page: Page) => page.evaluate(() => Math.floor((window as any).lastRandom * 2 ** 32));
const prompt = (page: Page) => page.locator('.game-prompt');

for (const player of players) {
  test(`${player.title}: a round played offline changes level and is saved`, async () => {
    test.setTimeout(60_000);
    const first = await phone.open();
    await first.page.goto(site.appUrl);
    await first.page.evaluate(() => navigator.serviceWorker.ready.then(() => {}));
    await first.close();
    await site.stop();

    const { page, close } = await openPhone();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${site.appUrl}#/play`);
    await page.getByRole('link', { name: player.title }).tap();
    await button(page, 'Start').tap();
    const status = page.locator('.game-status');
    const play = async (level: number, right: boolean) => {
      await expect(page.locator('.mark')).toHaveCount(0, { timeout: 8000 });
      await expect(prompt(page)).not.toContainText('One way', { timeout: 8000 });
      await expect(status).toContainText(`Level ${level}`);
      await expect(prompt(page)).toBeVisible({ timeout: 8000 });
      await player.play(page, level, await seed(page), right);
      await expect(prompt(page)).toHaveText(right ? 'Right' : player.miss);
    };
    for (let i = 0; i < 3; i++) await play(1, true);
    await play(2, false);
    await expect(status).toHaveText('Level 130 points');

    // Leaving the app pauses it, and coming back deals a new puzzle.
    const setHidden = (hidden: boolean) =>
      page.evaluate((value) => {
        Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (value ? 'hidden' : 'visible') });
        document.dispatchEvent(new Event('visibilitychange'));
      }, hidden);
    await setHidden(true);
    await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
    await expect(prompt(page)).toHaveCount(0);
    await setHidden(false);
    await button(page, 'Resume').tap();

    await expect(prompt(page)).toBeVisible({ timeout: 8000 });
    await page.clock.runFor(75_000);
    await play(1, true);
    await expect(page.locator('.game-score')).toHaveText('40 points');
    await expect(page.locator('.game-results')).toContainText('80%');
    await expect.poll(() => rows(page, 'gameState')).toEqual([{ gameId: player.id, level: 1, bestScore: 40 }]);
    expect(await rows(page, 'gameRounds')).toEqual([
      { id: 1, gameId: player.id, score: 40, accuracy: 0.8, level: 1, playedAt: expect.any(Number) },
    ]);
    await button(page, 'Finish').tap();
    await expect(page.getByText('Level 1 · Best score 40')).toBeVisible();
    expect(errors).toEqual([]);
    await close();
  });

  // Verdana is wider than the iPhone's font, and about as wide as the one on GitHub's test machines.
  test(`${player.title}: every level fits a 375px screen, also with 34px text`, async () => {
    test.slow();
    const { page, close } = await openPhone();
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto(`${site.appUrl}#/play/${player.id}`);
    await expect(button(page, 'Start')).toBeVisible();
    const problems = (size: number, font: string) =>
      page.evaluate(
        async ([px, wide, name]) => {
          const { style } = document.documentElement;
          style.setProperty('font-size', `${px}px`);
          for (const kind of ['--font-display', '--font-body']) wide ? style.setProperty(kind, wide) : style.removeProperty(kind);
          const stage = document.querySelector('.stage')!;
          const found = [...document.querySelectorAll('main *')].flatMap((el) => {
            const box = el.getBoundingClientRect();
            if (!box.width || el.closest('.visually-hidden')) return [];
            const outside = box.right > innerWidth + 1 || box.left < -1;
            const small = el.matches('button') && Math.min(box.width, box.height) < 44;
            const cut = el.matches('button, .sum, .clash-card, .game-prompt') && el.scrollWidth > el.clientWidth + 1 && !el.querySelector('.choice-badge');
            return outside || small || cut ? [`${name} at ${px}px: ${el.tagName}.${el.getAttribute('class')} ${el.textContent?.slice(0, 20)}`] : [];
          });
          // At the usual text size a whole puzzle is visible at once.
          if (px === 17 && stage.scrollHeight > stage.clientHeight + 1) found.push(`${name} scrolls by ${stage.scrollHeight - stage.clientHeight}px`);
          return found;
        },
        [size, font, `level ${level}`] as const,
      );
    let level = 0;
    const all: string[] = [];
    const measure = async () => {
      for (const [size, font] of [[34, ''], [34, 'Verdana'], [17, '']] as const) all.push(...(await problems(size, font)));
    };
    for (level = 1; level <= player.maxLevel; level++) {
      await putRow(page, 'gameState', { gameId: player.id, level, bestScore: 5 });
      await page.reload();
      await expect(page.locator('.countdown')).toBeVisible();
      await page.clock.runFor(3100);
      await expect(prompt(page)).toBeVisible();
      await measure();
      if (player.id === 'look-back') await page.clock.runFor(6000);
      await player.play(page, level, await seed(page), false);
      await expect(prompt(page)).toHaveText(player.miss);
      await measure();
    }
    expect(all).toEqual([]);
    await close();
  });
}
