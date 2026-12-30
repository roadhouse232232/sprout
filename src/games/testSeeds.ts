import { expect, it } from 'vitest';

/** Runs a check on 1,000 puzzles per level, each made twice to prove a seed always gives the same one. */
export function forEverySeed<P>(
  maxLevel: number,
  generate: (level: number, seed: number) => P,
  test: (puzzle: P, level: number) => void,
  /** Fewest different puzzles wanted among 1,000. */
  variety: (level: number) => number = () => 500,
) {
  for (let level = 1; level <= maxLevel; level++) {
    it(`level ${level}: 1,000 seeds give fair puzzles`, () => {
      const seen = new Set<string>();
      for (let seed = 0; seed < 1000; seed++) {
        const puzzle = generate(level, seed);
        expect(generate(level, seed)).toEqual(puzzle);
        test(puzzle, level);
        seen.add(JSON.stringify(puzzle));
      }
      expect(seen.size).toBeGreaterThanOrEqual(variety(level));
    });
  }
}
