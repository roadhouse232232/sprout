import { expect } from 'vitest';
import { forEverySeed } from '../testSeeds';
import { check, generate, MAX_LEVEL } from './puzzle';

/** Works the sum out from its text, separately from the generator. Multiplying and dividing go first. */
function work(text: string): number {
  const parts = text.split(' ');
  for (let i = 1; i < parts.length; ) {
    const [a, op, b] = [Number(parts[i - 1]), parts[i], Number(parts[i + 1])];
    if (op === '×' || op === '÷') parts.splice(i - 1, 3, String(op === '×' ? a * b : a / b));
    else i += 2;
  }
  return parts.slice(1).reduce((sum, part, i, rest) => (i % 2 ? sum : sum + (part === '+' ? 1 : -1) * Number(rest[i + 1])), Number(parts[0]));
}

forEverySeed(
  MAX_LEVEL,
  generate,
  (puzzle) => {
    expect(puzzle.text).toMatch(/^\d+( [+−×÷] \d+){1,2}$/);
    expect(work(puzzle.text)).toBe(puzzle.answer);
    expect(Number.isInteger(puzzle.answer)).toBe(true);
    expect(puzzle.answer).toBeGreaterThanOrEqual(0);
    expect(puzzle.answer).toBeLessThanOrEqual(999);
    expect(check(puzzle, puzzle.answer)).toBe(true);
    for (const off of [-10, -1, 1, 10]) expect(check(puzzle, puzzle.answer + off)).toBe(false);
  },
  () => 30,
);
