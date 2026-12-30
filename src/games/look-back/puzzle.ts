import { between, pickOne, seededRandom, shuffle } from '../random';
import { clearShapes, type ShapeName } from '../shapes';

export interface LookBackPuzzle {
  /** How many steps back to compare with. */
  back: number;
  /** Shown one at a time. The first `back` symbols are only to remember. */
  symbols: readonly ShapeName[];
}

/** Steps back, number of questions and number of different symbols, from level 1 up. */
const levels = [
  [1, 3, 3],
  [1, 5, 4],
  [2, 3, 4],
  [2, 4, 4],
  [2, 6, 5],
  [3, 3, 4],
  [3, 4, 5],
  [3, 6, 5],
  [4, 4, 5],
  [4, 6, 6],
] as const;

export const MAX_LEVEL = levels.length;

/** For each question, whether the symbol matches the one `back` steps earlier. */
export const answers = ({ back, symbols }: LookBackPuzzle): boolean[] =>
  symbols.slice(back).map((symbol, i) => symbol === symbols[i]);

export function generate(level: number, seed: number): LookBackPuzzle {
  const [back, questions, kinds] = levels[level - 1]!;
  const random = seededRandom(seed);
  const pool = shuffle(clearShapes, random).slice(0, kinds);
  // At least one of each answer, so always tapping the same button never works.
  const matches = between(1, questions - 1, random);
  const plan = shuffle(Array.from({ length: questions }, (_, i) => i < matches), random);
  const symbols: ShapeName[] = Array.from({ length: back }, () => pickOne(pool, random));
  for (const isMatch of plan) {
    const target = symbols[symbols.length - back]!;
    // Half of the others repeat a symbol seen nearby, which is the tempting mistake.
    const others = pool.filter((symbol) => symbol !== target);
    const nearby = others.filter((symbol) => symbols.slice(-back - 1).includes(symbol));
    symbols.push(isMatch ? target : pickOne(nearby.length && random() < 0.5 ? nearby : others, random));
  }
  return { back, symbols };
}

/** Every question has to be right. */
export function check(puzzle: LookBackPuzzle, given: readonly boolean[]): boolean {
  const correct = answers(puzzle);
  return given.length === correct.length && given.every((answer, i) => answer === correct[i]);
}
