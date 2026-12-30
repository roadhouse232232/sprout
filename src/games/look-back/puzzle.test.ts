import { expect } from 'vitest';
import { forEverySeed } from '../testSeeds';
import { check, generate, MAX_LEVEL } from './puzzle';

forEverySeed(MAX_LEVEL, generate, (puzzle) => {
  const { back, symbols } = puzzle;
  const truth: boolean[] = [];
  for (let i = back; i < symbols.length; i++) truth.push(symbols[i] === symbols[i - back]);
  expect(truth).toContain(true);
  expect(truth).toContain(false);
  expect(check(puzzle, truth)).toBe(true);
  // Exactly one answer: any other reply fails, and so does stopping early.
  truth.forEach((_, i) => expect(check(puzzle, truth.with(i, !truth[i]))).toBe(false));
  expect(check(puzzle, truth.slice(1))).toBe(false);
  expect(check(puzzle, truth.slice(0, -1))).toBe(false);
});
