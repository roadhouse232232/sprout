import { pickNumbers, seededRandom } from '../random';

export interface GridPuzzle {
  /** Tiles per side. */
  size: number;
  /** The tiles that light up, counted row by row from 0. */
  lit: readonly number[];
  showMs: number;
}

/** Side length and number of lit tiles, from level 1 up. */
const levels = [
  [3, 3],
  [3, 4],
  [4, 4],
  [4, 5],
  [4, 6],
  [4, 7],
  [5, 7],
  [5, 8],
  [5, 9],
  [5, 10],
  [5, 11],
  [5, 12],
] as const;

export const MAX_LEVEL = levels.length;

export function generate(level: number, seed: number): GridPuzzle {
  const [size, count] = levels[level - 1]!;
  return { size, lit: pickNumbers(count, size * size, seededRandom(seed)), showMs: 800 + 180 * count };
}

/** The order of the taps doesn't matter. */
export const check = ({ lit }: GridPuzzle, tapped: readonly number[]): boolean =>
  tapped.length === lit.length && lit.every((tile) => tapped.includes(tile));
