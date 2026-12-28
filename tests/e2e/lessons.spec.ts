import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { startPagesServer } from './pagesServer.ts';
import { createPhone } from './phone.ts';

const lesson = JSON.parse(readFileSync('content/lessons/business/biz-anchoring-001.json', 'utf8'));
let site: Awaited<ReturnType<typeof startPagesServer>>;
test.beforeEach(async () => {
  site = await startPagesServer();
});
test.afterEach(() => site.stop());

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });
const onCard = (page: Page, number: number) =>
  expect(page.getByRole('group', { name: `Card ${number} of ${lesson.cards.length}` })).toBeVisible();

async function openFromLearn(page: Page) {
  await page.goto(`${site.appUrl}#/learn`);
  await page.getByRole('link', { name: 'Business and marketing' }).tap();
  await page.getByRole('link', { name: lesson.title }).tap();
}
/** Presses the main button until the given card shows. */
async function goTo(page: Page, number: number) {
  const group = page.getByRole('group', { name: `Card ${number} of ` });
  for (let i = 0; i < 30 && !(await group.isVisible()); i++) await button(page, /^(Next|Show more|Skip)$/).tap();
  await onCard(page, number);
}

test('a lesson can be left partway, resumed after closing the app, and finished', async () => {
  const phone = await createPhone();
  const first = await phone.open();
  await openFromLearn(first.page);
  await onCard(first.page, 1);
  await goTo(first.page, 7);
  await button(first.page, 'Close lesson').tap();
  await expect(first.page.getByText('In progress')).toBeVisible();
  await first.close();

  const second = await phone.open();
  await openFromLearn(second.page);
  await onCard(second.page, 7);
  await goTo(second.page, lesson.cards.length);
  await button(second.page, 'Finish').tap();
  await expect(second.page.getByText('Done')).toBeVisible();

  // A finished lesson opens from the start and stays finished.
  await second.page.getByRole('link', { name: lesson.title }).tap();
  await onCard(second.page, 1);
  await goTo(second.page, 3);
  await button(second.page, 'Close lesson').tap();
  await expect(second.page.getByText('Done')).toBeVisible();
  const names = await second.page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));
  expect(names).toEqual(['sprout-db']);
  await second.close();
  await phone.remove();
});

test('tapping the right side goes on and the left side goes back', async ({ page }) => {
  await openFromLearn(page);
  await onCard(page, 1);
  const { width, height } = page.viewportSize()!;
  await page.touchscreen.tap(width * 0.8, height / 2);
  await onCard(page, 2);
  await page.touchscreen.tap(width * 0.1, height / 2);
  await onCard(page, 1);
  await page.touchscreen.tap(width * 0.1, height / 2);
  await onCard(page, 1);
});

test('a question ignores stray taps and explains right and wrong answers in words', async ({ page }) => {
  await openFromLearn(page);
  await goTo(page, 5);
  await page.touchscreen.tap(page.viewportSize()!.width - 8, 90);
  await onCard(page, 5);

  const question = lesson.questions[0];
  const wrong = question.options.find((option: { id: string }) => option.id !== question.answer);
  await button(page, wrong.text).tap();
  await expect(page.getByText('Not quite.')).toBeVisible();
  await expect(page.getByText('Your answer')).toBeVisible();
  await expect(page.getByText('Right answer')).toBeVisible();
  await expect(page.getByText(question.explanation)).toBeVisible();

  await goTo(page, 10);
  await button(page, 'False').tap();
  await expect(page.getByText('That’s right.')).toBeVisible();
});

test('a step-by-step diagram shows one part at a time', async ({ page }) => {
  await openFromLearn(page);
  await goTo(page, 6);
  const waiting = page.locator('[data-waiting]');
  await expect(waiting).toHaveCount(2);
  await button(page, 'Show more').tap();
  await expect(waiting).toHaveCount(1);
  await button(page, 'Show more').tap();
  await expect(waiting).toHaveCount(0);
  await button(page, 'Next').tap();
  await onCard(page, 7);
});

test('cards can be saved, opened and removed', async ({ page }) => {
  await openFromLearn(page);
  await goTo(page, 4);
  await button(page, 'Save card').tap();
  await expect(button(page, 'Save card')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Close lesson').tap();

  await page.goto(`${site.appUrl}#/learn/saved`);
  await expect(page.getByRole('heading', { name: 'This is anchoring' })).toBeVisible();
  await page.getByRole('link', { name: lesson.title }).tap();
  await onCard(page, 4);
  await button(page, 'Close lesson').tap();
  await button(page, 'Remove').tap();
  await expect(page.getByText('Nothing saved yet')).toBeVisible();
});

test('search finds a lesson by tag', async ({ page }) => {
  await page.goto(`${site.appUrl}#/learn`);
  await page.getByRole('searchbox').fill('negotiation');
  await expect(page.getByRole('link', { name: lesson.title })).toBeVisible();
  await page.getByRole('searchbox').fill('zebra');
  await expect(page.getByText('No lessons found')).toBeVisible();
});

test('the production build has no gallery', async ({ page }) => {
  await page.goto(`${site.appUrl}#/gallery`);
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible();
});

for (const size of [17, 23, 34]) {
  test(`every lesson card fits a 375px screen with ${size}px text`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await openFromLearn(page);
    await page.evaluate((px) => document.documentElement.style.setProperty('font-size', `${px}px`), size);
    for (let number = 1; number <= lesson.cards.length; number++) {
      await goTo(page, number);
      const problems = await page.evaluate(() => {
        const found: string[] = [];
        const stage = document.querySelector('.stage')!;
        if (stage.scrollWidth > stage.clientWidth) found.push('stage scrolls sideways');
        const card = document.querySelector('.card')!.getBoundingClientRect();
        if (card.top < stage.getBoundingClientRect().top - 7) found.push('top of card is cut off');
        for (const element of document.querySelectorAll('.player *')) {
          const { left, right } = element.getBoundingClientRect();
          if (left < -1 || right > innerWidth + 1) found.push(`${element.tagName}.${element.getAttribute('class')}`);
        }
        for (const control of document.querySelectorAll('.player button')) {
          const box = control.getBoundingClientRect();
          if (Math.min(box.width, box.height) < 44) found.push(`small button: ${control.textContent}`);
        }
        return found;
      });
      expect(problems, `card ${number}`).toEqual([]);
    }
  });
}
