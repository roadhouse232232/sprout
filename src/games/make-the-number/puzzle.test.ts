import { describe, expect, it } from 'vitest';
import { forEverySeed } from '../testSeeds';
import { check, combine, generate, MAX_LEVEL, reachable, replay, solutionText } from './puzzle';

forEverySeed(
  MAX_LEVEL,
  generate,
  (puzzle, level) => {
    const { numbers, target, solution, ops } = puzzle;
    expect(Number.isInteger(target) && target >= 1 && target <= 99).toBe(true);
    expect(numbers.every((n) => Number.isInteger(n) && n >= 1)).toBe(true);
    // Solvable, by the solution and also by plain arithmetic on its text.
    expect(check(puzzle, solution)).toBe(true);
    const sum = solutionText(puzzle).replaceAll('−', '-').replaceAll('×', '*').replaceAll('÷', '/');
    expect(sum).toMatch(/^[\d()+*/ -]+$/);
    expect(new Function(`return ${sum}`)()).toBe(target);
    expect(sum.match(/\d+/g)!.map(Number).sort()).toEqual([...numbers].sort());
    // Stopping early doesn't count, and neither does skipping.
    expect(check(puzzle, solution.slice(0, -1))).toBe(false);
    expect(check(puzzle, [])).toBe(false);
    if ([4, 7, 9].includes(level)) expect(reachable(numbers, ['+', '−']).has(target)).toBe(false);
    if ([8, 10].includes(level)) expect(reachable(numbers, ['+', '−', '×']).has(target)).toBe(false);
    expect(ops.length).toBeGreaterThan(1);
  },
  (level) => (level === 1 ? 60 : 300),
);

describe('steps', () => {
  const puzzle = { numbers: [2, 3, 7], ops: ['+', '−'] as const, target: 8, solution: [] };
  it('accept every way to reach the target', () => {
    expect(check(puzzle, [{ a: 2, op: '+', b: 1 }, { a: 3, op: '−', b: 0 }])).toBe(true);
    expect(check(puzzle, [{ a: 1, op: '−', b: 0 }, { a: 3, op: '+', b: 2 }])).toBe(true);
    expect(check(puzzle, [{ a: 0, op: '+', b: 1 }, { a: 3, op: '+', b: 2 }])).toBe(false);
  });
  it('reject using a tile twice, a sign that is not offered, and negatives or fractions', () => {
    expect(replay(puzzle, [{ a: 0, op: '+', b: 0 }])).toBeUndefined();
    expect(replay(puzzle, [{ a: 0, op: '+', b: 1 }, { a: 0, op: '+', b: 2 }])).toBeUndefined();
    expect(replay(puzzle, [{ a: 0, op: '×', b: 1 }])).toBeUndefined();
    expect([combine(2, '−', 3), combine(7, '÷', 2), combine(7, '÷', 0), combine(6, '÷', 2)]).toEqual([undefined, undefined, undefined, 3]);
  });
});
