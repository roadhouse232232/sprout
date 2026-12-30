import { pickOne, seededRandom, shuffle } from '../random';

/**
 * Chosen to stay apart for every common kind of color blindness, mostly by brightness.
 * The tests check that. Always drawn on `CARD`, in light and dark mode.
 */
export const inks = {
  White: '#ffffff',
  Yellow: '#ffd000',
  Blue: '#3f9bff',
  Red: '#f0503c',
  Gray: '#8d8d8d',
} as const;
export const CARD = '#141414';

export type Ink = keyof typeof inks;

export interface ColorClashPuzzle {
  word: Ink;
  ink: Ink;
  choices: readonly Ink[];
  /** The word disappears after this long. It stays if this is missing. */
  showMs?: number;
  /** Misleading ink for the words on the buttons, in the order of `choices`. */
  buttonInks?: readonly Ink[];
}

/** Number of colors, chance that word and ink differ, time shown, and misleading buttons. */
const levels: readonly (readonly [number, number, number?, boolean?])[] = [
  [3, 0.6],
  [4, 0.7],
  [4, 0.85],
  [5, 0.85],
  [5, 0.9, 1200],
  [5, 0.9, 800],
  [5, 0.9, 500],
  [5, 0.9, 1000, true],
  [5, 0.9, 700, true],
  [5, 0.9, 450, true],
  [5, 0.9, 300, true],
  [5, 0.9, 200, true],
];

export const MAX_LEVEL = levels.length;
/** From this level on, the buttons change places every time. */
const SHUFFLE_FROM = 4;

const others = (list: readonly Ink[], ink: Ink) => list.filter((item) => item !== ink);

export function generate(level: number, seed: number): ColorClashPuzzle {
  const [count, clash, showMs, tricky] = levels[level - 1]!;
  const random = seededRandom(seed);
  const colors = (['Blue', 'Yellow', 'Red', 'White', 'Gray'] as const).slice(0, count);
  const ink = pickOne(colors, random);
  const word = random() < clash ? pickOne(others(colors, ink), random) : ink;
  const choices = level < SHUFFLE_FROM ? colors : shuffle(colors, random);
  return {
    word,
    ink,
    choices,
    ...(showMs && { showMs }),
    ...(tricky && { buttonInks: choices.map((choice) => pickOne(others(colors, choice), random)) }),
  };
}

export const check = ({ ink }: ColorClashPuzzle, answer: Ink): boolean => answer === ink;
