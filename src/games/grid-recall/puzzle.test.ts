import { expect, it } from 'vitest';
import { check, generate, MAX_LEVEL } from './puzzle';

for (let level = 1; level <= MAX_LEVEL; level++) {
  it(`level ${level}: 1,000 seeds give fair puzzles with exactly one answer`, () => {
    const patterns = new Set<string>();
    const used = new Set<number>();
    const { size, lit: first } = generate(level, 0);
    for (let seed = 0; seed < 1000; seed++) {
      const puzzle = generate(level, seed);
      const { lit } = puzzle;
      expect(generate(level, seed)).toEqual(puzzle);
      expect([puzzle.size, lit.length]).toEqual([size, first.length]);
      expect(new Set(lit).size).toBe(lit.length);
      expect(lit.every((tile) => Number.isInteger(tile) && tile >= 0 && tile < size * size)).toBe(true);
      // Solvable in any order.
      expect(check(puzzle, [...lit].reverse())).toBe(true);
      // Nothing else is accepted: one tile short, one extra, or any one tile swapped.
      const dark = Array.from({ length: size * size }, (_, i) => i).filter((tile) => !lit.includes(tile));
      expect(dark.length).toBeGreaterThan(0);
      expect(check(puzzle, lit.slice(1))).toBe(false);
      expect(check(puzzle, [...lit, dark[0]!])).toBe(false);
      expect(check(puzzle, [...lit.slice(1), lit[1]!])).toBe(false);
      for (const tile of dark) expect(check(puzzle, [tile, ...lit.slice(1)])).toBe(false);
      patterns.add(lit.join());
      lit.forEach((tile) => used.add(tile));
    }
    // Varied: every tile gets used, and patterns rarely repeat (level 1 has only 84).
    expect(used.size).toBe(size * size);
    expect(patterns.size).toBeGreaterThan(level === 1 ? 80 : level === 2 ? 120 : 700);
  });
}

it('gets harder or stays level at every step', () => {
  for (let level = 2; level <= MAX_LEVEL; level++) {
    const [before, now] = [generate(level - 1, 1), generate(level, 1)];
    expect(now.size > before.size || now.lit.length > before.lit.length).toBe(true);
    expect(now.lit.length).toBeGreaterThanOrEqual(before.lit.length);
  }
});
