import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { startPagesServer } from './pagesServer.ts';
import { createPhone } from './phone.ts';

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

async function finishLesson(page: Page) {
  await page.goto(`${site.appUrl}#/lesson/${lesson.id}?card=c12`);
  await button(page, 'Finish').tap();
  await expect(page.getByText('Done')).toBeVisible();
}
async function openReview(page: Page) {
  await page.goto(`${site.appUrl}#/review`);
  await expect(page.getByRole('heading', { level: 1, name: 'Review' })).toBeVisible();
}
const due = (page: Page, count: number) => expect(page.getByText(`${count} due today`)).toBeVisible();
const comingOn = (page: Page, day: string) => page.locator('.coming li').filter({ hasText: day });

/** Answers the question on screen and returns its ID. */
async function answer(page: Page, right: boolean): Promise<string> {
  const prompt = await page.locator('.prompt').innerText();
  const question = lesson.questions.find((q: { prompt: string }) => q.prompt === prompt);
  const text =
    question.type === 'truefalse'
      ? String(right === question.answer).replace(/^t/, 'T').replace(/^f/, 'F')
      : question.options.find((o: { id: string }) => (o.id === question.answer) === right).text;
  await button(page, text).tap();
  await expect(page.getByText(right ? 'That’s right.' : 'Not quite.')).toBeVisible();
  return question.id;
}
/** Reads every row of a table straight from the phone's storage. */
const rows = (page: Page, table: string) =>
  page.evaluate(
    (name) =>
      new Promise<any[]>((resolve, reject) => {
        const open = indexedDB.open('sprout-db');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const request = open.result.transaction(name).objectStore(name).getAll();
          request.onsuccess = () => {
            open.result.close();
            resolve(request.result);
          };
        };
      }),
    table,
  );

test('a full review over a clock-change weekend: right answers wait, a miss returns sooner', async () => {
  // Saturday 11:30 pm. New York clocks go forward early on Sunday 14 March 2027.
  const saturday = await phone.open('2027-03-13T23:30:00-05:00');
  await openReview(saturday.page);
  await expect(saturday.page.getByText('Nothing to review yet')).toBeVisible();
  await finishLesson(saturday.page);
  await openReview(saturday.page);
  await due(saturday.page, 3);

  await saturday.page.getByRole('link', { name: 'Start review' }).tap();
  const missed = await answer(saturday.page, false);
  await expect(button(saturday.page, 'I guessed')).toHaveCount(0);
  await button(saturday.page, 'Next').tap();
  await answer(saturday.page, true);
  await button(saturday.page, 'Next').tap();
  await answer(saturday.page, true);
  await button(saturday.page, 'Next').tap();

  // The missed question comes back once. Missing it again changes nothing.
  const before = await rows(saturday.page, 'reviewCards');
  await expect(saturday.page.getByText('One more try')).toBeVisible();
  expect(await answer(saturday.page, false)).toBe(missed);
  await button(saturday.page, 'Next').tap();
  await expect(saturday.page.getByText('2 of 3 right on the first try')).toBeVisible();
  expect(await rows(saturday.page, 'reviewCards')).toEqual(before);
  expect(await rows(saturday.page, 'reviewLog')).toHaveLength(3);

  await button(saturday.page, 'Finish').tap();
  await expect(saturday.page.getByText('Done for today')).toBeVisible();
  await expect(comingOn(saturday.page, 'Tomorrow')).toContainText('1 question');
  await expect(comingOn(saturday.page, 'Thursday')).toContainText('2 questions');
  await saturday.close();

  // 40 minutes later it is Sunday, so the missed question is due.
  const sunday = await phone.open('2027-03-14T00:10:00-05:00');
  await openReview(sunday.page);
  await due(sunday.page, 1);
  await sunday.close();

  const thursday = await phone.open('2027-03-18T07:00:00-04:00');
  await openReview(thursday.page);
  await due(thursday.page, 3);
  await thursday.close();
});

test('closing the app mid-review keeps every answer', async () => {
  const first = await phone.open('2027-01-10T09:00:00-05:00');
  await finishLesson(first.page);
  await openReview(first.page);
  await first.page.getByRole('link', { name: 'Start review' }).tap();
  const answered = [await answer(first.page, true)];
  await button(first.page, 'Next').tap();
  answered.push(await answer(first.page, false));
  await first.close(); // No Next, no Close button.

  const second = await phone.open('2027-01-10T09:05:00-05:00');
  await openReview(second.page);
  await due(second.page, 1);
  const log = await rows(second.page, 'reviewLog');
  expect(log.map((entry) => [entry.questionId, entry.rating, entry.day])).toEqual([
    [answered[0], 'good', '2027-01-10'],
    [answered[1], 'again', '2027-01-10'],
  ]);
  await second.page.getByRole('link', { name: 'Start review' }).tap();
  expect(answered).not.toContain(await answer(second.page, true));
  await second.close();
});

test('"I guessed" brings a right answer back sooner, and can be undone', async () => {
  const { page, close } = await phone.open('2027-01-10T09:00:00-05:00');
  await finishLesson(page);
  await openReview(page);
  await page.getByRole('link', { name: 'Start review' }).tap();
  const id = await answer(page, true);
  const saved = async () => {
    const [entry] = await rows(page, 'reviewLog');
    const card = (await rows(page, 'reviewCards')).find((item) => item.questionId === id);
    return [entry.rating, card.dueDay, card.reps];
  };
  const good = await saved();
  expect(good[0]).toBe('good');
  await button(page, 'I guessed').tap();
  await expect.poll(async () => (await saved())[0]).toBe('hard');
  const hard = await saved();
  expect(hard[1] < good[1]).toBe(true);
  expect(hard[2]).toBe(1);
  await button(page, 'I guessed').tap();
  await expect.poll(saved).toEqual(good);
  expect(await rows(page, 'reviewLog')).toHaveLength(1);
  await close();
});

test('the daily limit lets extra questions wait, without blame', async () => {
  const { page, close } = await phone.open('2027-01-10T09:00:00-05:00');
  await finishLesson(page);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const open = indexedDB.open('sprout-db');
        open.onsuccess = () => {
          const change = open.result.transaction('settings', 'readwrite');
          change.objectStore('settings').put({ key: 'reviewLimit', value: 2 });
          change.oncomplete = () => {
            open.result.close();
            resolve();
          };
        };
      }),
  );
  await openReview(page);
  await page.reload();
  await due(page, 2);
  await expect(page.getByText('1 more question can wait until tomorrow.')).toBeVisible();
  await expect(comingOn(page, 'Tomorrow')).toContainText('1 question');
  await page.getByRole('link', { name: 'Start review' }).tap();
  for (let i = 0; i < 2; i++) {
    await answer(page, true);
    await button(page, 'Next').tap();
  }
  await button(page, 'Finish').tap();
  await expect(page.getByText('You’ve reached today’s limit.')).toBeVisible();
  await close();
});

test('a phone with Phase 1 progress keeps it and gains review', async () => {
  const { page, close } = await phone.open('2027-01-10T09:00:00-05:00');
  await page.goto(site.otherAppUrl);
  // Exactly what the Phase 1 release stored. Dexie saves version 1 as 10.
  await page.evaluate(
    (lessonId) =>
      new Promise<void>((resolve) => {
        const open = indexedDB.open('sprout-db', 10);
        open.onupgradeneeded = () => {
          const progress = open.result.createObjectStore('lessonProgress', { keyPath: 'lessonId' });
          const saved = open.result.createObjectStore('savedCards', { keyPath: ['lessonId', 'cardId'] });
          saved.createIndex('savedAt', 'savedAt');
          progress.put({ lessonId, status: 'done', lastCardId: 'c12', startedAt: 1, completedAt: 2 });
          saved.put({ lessonId, cardId: 'c4', savedAt: 3 });
        };
        open.onsuccess = () => {
          open.result.close();
          resolve();
        };
      }),
    lesson.id,
  );
  await openReview(page);
  await due(page, 3);
  expect(await rows(page, 'lessonProgress')).toEqual([
    { lessonId: lesson.id, status: 'done', lastCardId: 'c12', startedAt: 1, completedAt: 2 },
  ]);
  expect(await rows(page, 'savedCards')).toEqual([{ lessonId: lesson.id, cardId: 'c4', savedAt: 3 }]);
  await close();
});

for (const size of [17, 34]) {
  test(`review fits a 375px screen with ${size}px text`, async () => {
    const { page, close } = await phone.open('2027-01-10T09:00:00-05:00');
    await page.setViewportSize({ width: 375, height: 667 });
    await finishLesson(page);
    await openReview(page);
    await page.evaluate((px) => document.documentElement.style.setProperty('font-size', `${px}px`), size);
    const outside = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('main, main *')]
          .filter((el) => el.getBoundingClientRect().right > innerWidth + 1 || el.getBoundingClientRect().left < -1)
          .map((el) => `${el.tagName}.${el.getAttribute('class')}`),
      );
    await due(page, 3);
    expect(await outside()).toEqual([]);
    await page.getByRole('link', { name: 'Start review' }).tap();
    await answer(page, true);
    expect(await outside()).toEqual([]);
    await close();
  });
}
