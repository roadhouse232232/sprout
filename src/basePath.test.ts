import { expect, it } from 'vitest';
import { normalizeBasePath } from './basePath';

it.each([
  [undefined, '/sprout/'],
  ['', '/'],
  ['/', '/'],
  ['learning', '/learning/'],
  ['/learning', '/learning/'],
  ['/learning/', '/learning/'],
])('turns %s into %s', (input, expected) => {
  expect(normalizeBasePath(input)).toBe(expected);
});
