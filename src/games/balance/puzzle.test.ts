import { expect } from 'vitest';
import type { ShapeName } from '../shapes';
import { forEverySeed } from '../testSeeds';
import { type BalancePuzzle, check, generate, MAX_LEVEL } from './puzzle';

/** Tries every set of weights from 1 to 9, and collects each item that could be the answer. */
function possibleAnswers({ items, scales, ask }: BalancePuzzle): Set<ShapeName> {
  const place = new Map(items.map((item, i) => [item, i]));
  const clues = scales.map(({ left, right, heavier }) => {
    const sides = [left, right].map((side) => side.map((item) => place.get(item)!)) as [number[], number[]];
    return { sides, heavier, last: Math.max(...sides.flat()) };
  });
  const weights: number[] = [];
  const found = new Set<ShapeName>();
  const total = (side: number[]) => side.reduce((sum, i) => sum + weights[i]!, 0);
  (function choose(i: number) {
    if (i === items.length) {
      const extreme = ask === 'heaviest' ? Math.max(...weights) : Math.min(...weights);
      items.forEach((item, n) => weights[n] === extreme && found.add(item));
      return;
    }
    for (let weight = 1; weight <= 9; weight++) {
      weights[i] = weight;
      const fits = clues.every(({ sides, heavier, last }) => {
        if (last !== i) return true;
        const difference = total(sides[0]) - total(sides[1]);
        return heavier === 'level' ? difference === 0 : heavier === 'left' ? difference > 0 : difference < 0;
      });
      if (fits) choose(i + 1);
    }
    weights.length = i;
  })(0);
  return found;
}

forEverySeed(MAX_LEVEL, generate, (puzzle) => {
  expect(new Set(puzzle.items).size).toBe(puzzle.items.length);
  expect([...possibleAnswers(puzzle)]).toEqual([puzzle.answer]);
  expect(puzzle.items.filter((item) => check(puzzle, item))).toEqual([puzzle.answer]);
  for (const { left, right } of puzzle.scales) expect(Math.max(left.length, right.length)).toBeLessThanOrEqual(3);
});
