// Draws the PNG icons from public/icons/icon.svg. Run `npm run icons` after changing the SVG.
import { readFile } from 'node:fs/promises';
import { webkit } from '@playwright/test';

const folder = new URL('../public/icons/', import.meta.url);
const svg = await readFile(new URL('icon.svg', folder), 'utf8');
const outputs = [
  ['apple-touch-icon.png', 180],
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  // The drawing stays inside the central safe circle, so the same art works when masked.
  ['icon-maskable-512.png', 512],
] as const;

const browser = await webkit.launch();
for (const [name, size] of outputs) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
  await page.screenshot({ path: decodeURIComponent(new URL(name, folder).pathname) });
  await page.close();
}
await browser.close();
