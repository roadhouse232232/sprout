import { between, pickOne, seededRandom, shuffle } from '../random';
import { clearShapes, type Figure, type MirrorShape, mirrorShapes, pointingShapes, type ShapeName } from '../shapes';

type Kind = 'shape' | 'similar' | 'turn' | 'mirror';

export interface OddOneOutPuzzle {
  kind: Kind;
  /** Shapes per side. */
  size: number;
  figures: readonly Figure[];
  /** Position of the one that differs, counted row by row from 0. */
  odd: number;
}

const similar: readonly (readonly [ShapeName, ShapeName])[] = [
  ['hexagon', 'octagon'],
  ['octagon', 'circle'],
  ['star', 'six-point star'],
];

/** What differs, shapes per side, and how many degrees the odd one is turned. */
const levels: readonly (readonly [Kind, number, number?])[] = [
  ['shape', 3],
  ['shape', 4],
  ['similar', 3],
  ['turn', 4, 90],
  ['similar', 4],
  ['turn', 4, 45],
  ['similar', 5],
  ['turn', 5, 30],
  ['mirror', 3],
  ['turn', 5, 20],
  ['mirror', 4],
  ['mirror', 5],
];

export const MAX_LEVEL = levels.length;

export function generate(level: number, seed: number): OddOneOutPuzzle {
  const [kind, size, degrees = 0] = levels[level - 1]!;
  const random = seededRandom(seed);
  const count = size * size;
  const odd = between(0, count - 1, random);
  const fill = (make: (isOdd: boolean) => Figure) => Array.from({ length: count }, (_, i) => make(i === odd));

  if (kind === 'turn') {
    const shape = pickOne(pointingShapes, random);
    const turn = 45 * between(0, 7, random);
    const oddTurn = (turn + (random() < 0.5 ? degrees : 360 - degrees)) % 360;
    return { kind, size, odd, figures: fill((isOdd) => ({ shape, turn: isOdd ? oddTurn : turn })) };
  }
  if (kind === 'mirror') {
    const shape = pickOne(Object.keys(mirrorShapes) as MirrorShape[], random);
    const flip = random() < 0.5;
    return { kind, size, odd, figures: fill((isOdd) => ({ shape, turn: 90 * between(0, 3, random), mirrored: isOdd !== flip })) };
  }
  const [most, one] = shuffle(kind === 'similar' ? pickOne(similar, random) : shuffle(clearShapes, random).slice(0, 2), random);
  return { kind, size, odd, figures: fill((isOdd) => ({ shape: isOdd ? one! : most! })) };
}

export const check = ({ odd }: OddOneOutPuzzle, answer: number): boolean => answer === odd;
