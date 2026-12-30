import { between, pickNumbers, pickOne, seededRandom, shuffle } from '../random';
import { clearShapes, type ShapeName } from '../shapes';

export interface Scale {
  left: readonly ShapeName[];
  right: readonly ShapeName[];
  /** The side that hangs lower, or level. */
  heavier: 'left' | 'right' | 'level';
}

export interface BalancePuzzle {
  ask: 'heaviest' | 'lightest';
  items: readonly ShapeName[];
  scales: readonly Scale[];
  answer: ShapeName;
}

/** Number of items, scales that need working out, and whether it can ask for the lightest. */
const levels: readonly (readonly [number, number, boolean])[] = [
  [3, 0, false],
  [3, 0, true],
  [3, 1, true],
  [4, 0, true],
  [3, 2, true],
  [4, 1, true],
  [5, 0, true],
  [4, 2, true],
  [5, 1, true],
  [4, 3, true],
  [5, 2, true],
  [5, 4, true],
];

export const MAX_LEVEL = levels.length;
const MAX_WEIGHT = 9;

type Side = readonly number[];
interface Clue {
  heavy: Side;
  light: Side;
  level: boolean;
}

/** Clues that are true for these weights and prove that `high` is heavier than `low`. */
function trickClues(weights: readonly number[], high: number, low: number): Clue[] {
  const [a, b] = [weights[high]!, weights[low]!];
  const clues: Clue[] = [];
  for (const count of [2, 3]) {
    if (a === count * b) clues.push({ heavy: [high], light: Array(count).fill(low), level: true });
  }
  if (a > 2 * b) clues.push({ heavy: [high], light: [low, low], level: false });
  weights.forEach((weight, other) => {
    if (other === high || other === low) return;
    if (a === b + weight) clues.push({ heavy: [high], light: [low, other], level: true });
    // The same extra item on both sides changes nothing.
    clues.push({ heavy: [high, other], light: [low, other], level: false });
  });
  return clues;
}

export function generate(level: number, seed: number): BalancePuzzle {
  const [count, tricks, canAskLightest] = levels[level - 1]!;
  const random = seededRandom(seed);
  const items = shuffle(clearShapes, random).slice(0, count);
  const weights = shuffle(pickNumbers(count, MAX_WEIGHT, random), random).map((n) => n + 1);
  const ask = canAskLightest && random() < 0.5 ? 'lightest' : 'heaviest';

  // The answer comes first. Every other item is then beaten by one that came before it,
  // so the scales always lead back to the answer and to nothing else.
  const order = [...items.keys()].sort((a, b) => (ask === 'heaviest' ? 1 : -1) * (weights[b]! - weights[a]!));
  const tricky = new Set(pickNumbers(tricks, count - 1, random));
  const scales = order.slice(1).map((item, i): Scale => {
    const before = random() < 0.7 ? order[i]! : order[between(0, i, random)]!;
    const [high, low] = ask === 'heaviest' ? [before, item] : [item, before];
    const clue = tricky.has(i)
      ? pickOne(trickClues(weights, high, low), random)
      : { heavy: [high], light: [low], level: false };
    const [heavy, light] = [clue.heavy, clue.light].map((side) => shuffle(side, random).map((n) => items[n]!)) as [ShapeName[], ShapeName[]];
    const flip = random() < 0.5;
    return {
      left: flip ? light : heavy,
      right: flip ? heavy : light,
      heavier: clue.level ? 'level' : flip ? 'right' : 'left',
    };
  });
  return { ask, items, scales: shuffle(scales, random), answer: items[order[0]!]! };
}

export const check = ({ answer }: BalancePuzzle, given: ShapeName): boolean => given === answer;
