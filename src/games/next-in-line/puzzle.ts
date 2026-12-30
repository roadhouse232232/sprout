import { between, pickOne, seededRandom, shuffle } from '../random';
import { clearShapes, type Figure, pointingShapes, type ShapeName } from '../shapes';

export interface PatternFigure extends Required<Pick<Figure, 'shape' | 'turn' | 'outline'>> {
  /** Dots under the shape. 0 when dots aren't part of the pattern. */
  dots: number;
}
type Part = keyof PatternFigure;

export interface NextInLinePuzzle {
  shown: readonly PatternFigure[];
  choices: readonly PatternFigure[];
  next: PatternFigure;
}

/** Enough to see every pattern repeat, and with the empty place it fills two rows of four. */
export const SHOWN = 7;

/**
 * What changes, and how: a number is how many steps until it repeats,
 * and `by` is how many degrees it turns at each step.
 */
interface Rules {
  shape?: 2 | 3 | 4;
  outline?: 2 | 3;
  dots?: 3;
  by?: 45 | 90 | 135;
}
const levels: readonly Rules[] = [
  { shape: 2 },
  { shape: 3 },
  { by: 90 },
  { shape: 2, dots: 3 },
  { by: 45 },
  { shape: 3, outline: 2 },
  { by: 90, outline: 3 },
  { shape: 4, outline: 3 },
  { by: 45, shape: 3 },
  { shape: 4, dots: 3, outline: 2 },
  { by: 135, outline: 3 },
  { by: 45, shape: 4, dots: 3 },
];

export const MAX_LEVEL = levels.length;

const sameFigure = (a: PatternFigure, b: PatternFigure) =>
  a.shape === b.shape && a.turn === b.turn && a.outline === b.outline && a.dots === b.dots;

export function generate(level: number, seed: number): NextInLinePuzzle {
  const rules = levels[level - 1]!;
  const random = seededRandom(seed);
  const pool: readonly ShapeName[] = shuffle(rules.by ? pointingShapes : clearShapes, random);
  const shapes = pool.slice(0, Math.min(rules.shape ?? 1, 3));
  // Four steps use three shapes, such as A B A C.
  if (rules.shape === 4) shapes.splice(2, 0, shapes[0]!);
  const outlines = rules.outline === 3 ? shuffle([true, false, random() < 0.5], random) : rules.outline ? shuffle([true, false], random) : [false];
  const dots = rules.dots ? shuffle([1, 2, 3], random) : [0];
  const start = 45 * between(0, 7, random);
  const by = (rules.by ?? 0) * (random() < 0.5 ? 1 : -1);

  const at = (step: number): PatternFigure => ({
    shape: shapes[step % shapes.length]!,
    outline: outlines[step % outlines.length]!,
    dots: dots[step % dots.length]!,
    turn: rules.by ? (((start + by * step) % 360) + 360) % 360 : 0,
  });
  const next = at(SHOWN);

  // Wrong choices get one or two changing parts wrong.
  const values: { [P in Part]: PatternFigure[P][] } = {
    shape: rules.shape ? [...new Set([...shapes, ...pool.slice(0, 4)])] : [next.shape],
    outline: rules.outline ? [true, false] : [next.outline],
    dots: rules.dots ? [1, 2, 3] : [0],
    turn: rules.by ? [0, 1, 2, 3, 4, 5, 6, 7].map((n) => (next.turn + n * (rules.by === 90 ? 90 : 45)) % 360) : [0],
  };
  const parts = (Object.keys(values) as Part[]).filter((part) => values[part].length > 1);
  const choices = [next];
  while (choices.length < 4) {
    const wrong = { ...next };
    for (const part of shuffle(parts, random).slice(0, random() < 0.6 ? 1 : 2)) {
      Object.assign(wrong, { [part]: pickOne<unknown>(values[part], random) });
    }
    if (!choices.some((choice) => sameFigure(choice, wrong))) choices.push(wrong);
  }
  return { shown: Array.from({ length: SHOWN }, (_, step) => at(step)), choices: shuffle(choices, random), next };
}

/** The answer is the position of a choice. */
export const check = ({ choices, next }: NextInLinePuzzle, answer: number): boolean =>
  !!choices[answer] && sameFigure(choices[answer], next);
