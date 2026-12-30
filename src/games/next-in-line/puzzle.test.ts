import { expect } from 'vitest';
import { forEverySeed } from '../testSeeds';
import { check, generate, MAX_LEVEL, SHOWN } from './puzzle';

/** Every sensible next value: any repeat of up to 4 steps, or the same turn each time. */
function predictions(seen: readonly unknown[], isTurn: boolean): Set<unknown> {
  const found = new Set<unknown>();
  for (const length of [1, 2, 3, 4]) {
    if (seen.every((value, i) => i < length || value === seen[i - length])) found.add(seen[seen.length - length]);
  }
  if (isTurn) {
    const turns = seen as number[];
    const by = (turns[1]! - turns[0]! + 360) % 360;
    if (turns.every((turn, i) => i === 0 || (turns[i - 1]! + by) % 360 === turn)) found.add((turns.at(-1)! + by) % 360);
  }
  return found;
}

forEverySeed(
  MAX_LEVEL,
  generate,
  (puzzle) => {
    const { shown, choices, next } = puzzle;
    expect(shown).toHaveLength(SHOWN);
    expect(new Set(choices.map((choice) => JSON.stringify(Object.entries(choice).sort()))).size).toBe(4);
    for (const part of ['shape', 'turn', 'outline', 'dots'] as const) {
      // However you read the pattern, it leads to the same figure.
      expect([...predictions(shown.map((figure) => figure[part]), part === 'turn')], part).toEqual([next[part]]);
    }
    expect(choices.filter((_, i) => check(puzzle, i))).toEqual([next]);
    expect(check(puzzle, 4)).toBe(false);
  },
);
