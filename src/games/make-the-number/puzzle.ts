import { pickNumbers, pickOne, seededRandom, shuffle } from '../random';

export type Op = '+' | '−' | '×' | '÷';

/**
 * Combines two tiles into a new one. Tiles are numbered: first the given numbers,
 * then the result of each step in turn.
 */
export interface Step {
  a: number;
  op: Op;
  b: number;
}

export interface MakeNumberPuzzle {
  numbers: readonly number[];
  ops: readonly Op[];
  target: number;
  /** One way to do it. There may be others, and all of them count. */
  solution: readonly Step[];
}

/** Only whole numbers from 0 up are allowed, so some steps give nothing. */
export function combine(a: number, op: Op, b: number): number | undefined {
  if (op === '+') return a + b;
  if (op === '×') return a * b;
  if (op === '−') return a >= b ? a - b : undefined;
  return b && a % b === 0 ? a / b : undefined;
}

/** Plays the steps. Gives every tile made so far and which are left, or undefined if a step isn't allowed. */
export function replay({ numbers, ops }: Pick<MakeNumberPuzzle, 'numbers' | 'ops'>, steps: readonly Step[]) {
  const values = [...numbers];
  const texts = numbers.map(String);
  const left = new Set(numbers.keys());
  for (const { a, op, b } of steps) {
    if (a === b || !ops.includes(op) || !left.delete(a) || !left.delete(b)) return undefined;
    const value = combine(values[a]!, op, values[b]!);
    if (value === undefined) return undefined;
    left.add(values.length);
    values.push(value);
    texts.push(`(${texts[a]} ${op} ${texts[b]})`);
  }
  return { values, texts, left: [...left] };
}

/** The solution as one line, such as "(7 − 2) × 3". */
export const solutionText = (puzzle: MakeNumberPuzzle): string =>
  replay(puzzle, puzzle.solution)!.texts.at(-1)!.slice(1, -1);

/** Every number that uses all the given numbers once. */
export function reachable(numbers: readonly number[], ops: readonly Op[], found = new Set<number>()): Set<number> {
  if (numbers.length === 1) return found.add(numbers[0]!);
  for (let i = 0; i < numbers.length; i++) {
    for (let j = 0; j < numbers.length; j++) {
      if (i === j) continue;
      const rest = numbers.filter((_, k) => k !== i && k !== j);
      for (const op of ops) {
        // The order doesn't matter for these two.
        if (i > j && (op === '+' || op === '×')) continue;
        const value = combine(numbers[i]!, op, numbers[j]!);
        if (value !== undefined) reachable([...rest, value], ops, found);
      }
    }
  }
  return found;
}

/** How many numbers, the largest one, the signs, and signs that are not enough on their own. */
const levels: readonly (readonly [number, number, string, string?])[] = [
  [2, 9, '+−'],
  [3, 9, '+−'],
  [3, 9, '+−×'],
  [3, 12, '+−×', '+−'],
  [4, 9, '+−'],
  [4, 9, '+−×'],
  [4, 12, '+−×', '+−'],
  [3, 12, '+−×÷', '+−×'],
  [4, 12, '+−×÷', '+−'],
  [4, 15, '+−×÷', '+−×'],
];

export const MAX_LEVEL = levels.length;
const MAX_TARGET = 99;

export function generate(level: number, seed: number): MakeNumberPuzzle {
  const [count, largest, signs, notEnough] = levels[level - 1]!;
  const random = seededRandom(seed);
  const ops = [...signs] as Op[];
  // Play random steps until they make a good target. That proves it can be reached.
  for (;;) {
    const numbers = shuffle(pickNumbers(count, largest, random), random).map((n) => n + 1);
    const solution: Step[] = [];
    const left = [...numbers.keys()];
    const values = [...numbers];
    while (left.length > 1) {
      const [i, j] = pickNumbers(2, left.length, random) as [number, number];
      const [a, b] = random() < 0.5 ? [left[i]!, left[j]!] : [left[j]!, left[i]!];
      const op = pickOne(ops, random);
      const value = combine(values[a]!, op, values[b]!);
      // Steps such as × 1 or − 0 would be dull.
      if (value === undefined || value === values[a] || value === values[b]) break;
      solution.push({ a, op, b });
      left.splice(j, 1);
      left.splice(i, 1);
      left.push(values.length);
      values.push(value);
    }
    if (left.length > 1) continue;
    const target = values.at(-1)!;
    if (target < 1 || target > MAX_TARGET || numbers.includes(target)) continue;
    // Just adding everything up would be too easy.
    if (count > 2 && target === numbers.reduce((sum, n) => sum + n, 0)) continue;
    if (notEnough && reachable(numbers, [...notEnough] as Op[]).has(target)) continue;
    return { numbers, ops, target, solution };
  }
}

export function check(puzzle: MakeNumberPuzzle, steps: readonly Step[]): boolean {
  const end = replay(puzzle, steps);
  return end?.left.length === 1 && end.values[end.left[0]!] === puzzle.target;
}
