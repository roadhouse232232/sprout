import { expect, type Page, test } from '@playwright/test';
import { questionSamples } from '../../src/dev/questionSamples.ts';

const sample = (page: Page, id: string) => page.getByRole('region', { name: id });
const question = <T extends 'order' | 'match'>(id: string, type: T) => {
  const found = questionSamples.find((item) => item.id === id);
  if (found?.type !== type) throw new Error('wrong sample');
  return found as Extract<typeof found, { type: T }>;
};
test.beforeEach(({ page }) => page.goto('#/gallery').then(() => {}));

test('an order question starts mixed up and can be undone, checked and explained', async ({ page }) => {
  const box = sample(page, 'sample-order');
  const { items } = question('sample-order', 'order');
  const check = box.getByRole('button', { name: 'Check order' });
  const start = await box.locator('button.choice').allInnerTexts();
  expect(start.map((text) => text.trim())).not.toEqual(items.map((item) => item.text));

  const tap = (i: number) => box.getByRole('button', { name: items[i]!.text }).tap();
  await expect(check).toBeDisabled();
  for (const i of [1, 0, 2, 3]) await tap(i);
  await expect(check).toBeEnabled();
  await tap(3);
  await expect(check).toBeDisabled();
  await tap(3);
  await check.tap();
  await expect(box.getByText('Not quite.')).toBeVisible();
  await expect(box.getByText('You put this at 2')).toBeVisible();
  await expect(box.getByText('Right place')).toHaveCount(2);

  await page.reload();
  for (const i of [0, 1, 2, 3]) await tap(i);
  await check.tap();
  await expect(box.getByText('That’s right.')).toBeVisible();
});

test('a match question can be changed, checked and explained', async ({ page }) => {
  const box = sample(page, 'sample-match');
  const { pairs } = question('sample-match', 'match');
  const check = box.getByRole('button', { name: 'Check matches' });
  const pair = async (left: number, right: number) => {
    await box.getByRole('button', { name: `${pairs[left]!.left},` }).tap();
    await box.locator('.pool').getByRole('button', { name: pairs[right]!.right }).tap();
  };
  await pair(0, 1);
  await pair(1, 0);
  await expect(check).toBeDisabled();
  await pair(2, 2);
  await check.tap();
  await expect(box.getByText('Not quite.')).toBeVisible();
  await expect(box.getByText('You chose: Largest planet')).toBeVisible();
  await expect(box.getByText('Right match')).toHaveCount(1);

  await page.reload();
  await pair(0, 1);
  await pair(1, 1); // Takes the match away from the first item.
  await pair(2, 2);
  await expect(check).toBeDisabled();
  await pair(0, 0);
  await check.tap();
  await expect(box.getByText('That’s right.')).toBeVisible();
});

for (const size of [17, 23, 34]) {
  test(`order and match questions fit a 375px screen with ${size}px text`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.locator('.sample-question')).toHaveCount(4);
    await page.evaluate((px) => document.documentElement.style.setProperty('font-size', `${px}px`), size);
    const problems = () =>
      page.evaluate(() => {
        const found = new Set<string>();
        for (const element of document.querySelectorAll('.sample-question *')) {
          const box = element.getBoundingClientRect();
          const name = `${element.tagName}.${element.getAttribute('class')}`;
          if (box.right > innerWidth - 23 || box.left < 23) found.add(`${name} is outside`);
          if (element.scrollWidth > element.clientWidth + 1 && element.clientWidth) found.add(`${name} is cut off`);
          if (element.tagName === 'BUTTON' && box.height < 44) found.add(`${name} is too small`);
        }
        return [...found];
      });
    expect(await problems()).toEqual([]);
    for (const id of ['longest-order', 'longest-match']) {
      const box = sample(page, id);
      if (id.endsWith('order')) for (const item of await box.locator('button.choice').all()) await item.tap();
      else for (const chip of await box.locator('.chip').all()) await chip.tap();
      await box.getByRole('button', { name: /^Check/ }).tap();
    }
    expect(await problems()).toEqual([]);
  });
}
