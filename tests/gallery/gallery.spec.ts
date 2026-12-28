import { expect, test } from '@playwright/test';

// 17px is the iPhone default, 23px the largest ordinary size, 34px a larger accessibility size.
for (const size of [17, 23, 34]) {
  test(`every diagram fits a 375px screen with ${size}px text`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('#/gallery');
    await expect(page.locator('.diagram')).toHaveCount(20);
    await page.evaluate((px) => document.documentElement.style.setProperty('font-size', `${px}px`), size);

    const problems = await page.evaluate(() => {
      const found: string[] = [];
      if (document.documentElement.scrollWidth > innerWidth) found.push('page scrolls sideways');
      for (const diagram of document.querySelectorAll('.diagram')) {
        const outer = diagram.getBoundingClientRect();
        const words: { text: string; box: DOMRect }[] = [];
        const walker = document.createTreeWalker(diagram, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const range = document.createRange();
          range.selectNodeContents(walker.currentNode);
          const text = walker.currentNode.textContent!;
          const parent = walker.currentNode.parentElement!.getBoundingClientRect();
          for (const box of range.getClientRects()) {
            const name = `${diagram.className}: "${text.slice(0, 20)}"`;
            if (box.left < outer.left - 1 || box.right > outer.right + 1) found.push(`${name} leaves the diagram`);
            if (box.left < parent.left - 1 || box.right > parent.right + 1) found.push(`${name} leaves its box`);
            words.push({ text, box });
          }
        }
        for (const [i, a] of words.entries()) {
          for (const b of words.slice(i + 1)) {
            const across = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
            const down = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
            // Line boxes touch slightly by design. A real collision overlaps much more.
            if (across > 2 && down > a.box.height * 0.4) found.push(`${diagram.className}: "${a.text}" overlaps "${b.text}"`);
          }
        }
      }
      return [...new Set(found)];
    });
    expect(problems).toEqual([]);
  });
}
