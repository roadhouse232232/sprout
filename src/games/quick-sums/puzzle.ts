import { between, seededRandom } from '../random';

export interface QuickSum {
  text: string;
  answer: number;
}

type Make = (number: (min: number, max: number) => number) => QuickSum;

const add = (a: number, b: number): QuickSum => ({ text: `${a} + ${b}`, answer: a + b });
/** The larger number goes first, so answers never go below zero. */
const take = (a: number, b: number): QuickSum => {
  const [high, low] = a > b ? [a, b] : [b, a];
  return { text: `${high} − ${low}`, answer: high - low };
};
const times = (a: number, b: number): QuickSum => ({ text: `${a} × ${b}`, answer: a * b });
/** Built backwards from the answer, so it always comes out whole. */
const share = (answer: number, by: number): QuickSum => ({ text: `${answer * by} ÷ ${by}`, answer });

const levels: readonly Make[] = [
  (n) => add(n(1, 9), n(1, 9)),
  (n) => (n(0, 1) ? add(n(5, 15), n(2, 9)) : take(n(8, 18), n(1, 9))),
  (n) => (n(0, 1) ? add(n(12, 79), n(3, 9)) : take(n(21, 89), n(3, 9))),
  (n) => times(n(2, 9), n(2, 5)),
  (n) => (n(0, 1) ? add(n(12, 59), n(11, 40)) : take(n(41, 99), n(11, 40))),
  (n) => times(n(3, 9), n(4, 9)),
  (n) => share(n(3, 12), n(3, 9)),
  (n) => {
    const [a, b] = [n(12, 49), n(11, 39)];
    const c = n(3, 19);
    return { text: `${a} + ${b} − ${c}`, answer: a + b - c };
  },
  (n) => times(n(12, 29), n(3, 8)),
  (n) => {
    const [a, b, c] = [n(4, 12), n(4, 9), n(5, 15)];
    return n(0, 1) ? { text: `${a} × ${b} + ${c}`, answer: a * b + c } : { text: `${a} × ${b} − ${c}`, answer: a * b - c };
  },
  (n) => (n(0, 1) ? add(n(120, 799), n(35, 199)) : take(n(320, 999), n(35, 199))),
  (n) => {
    const [a, b, c] = [n(13, 39), n(4, 9), n(12, 49)];
    return n(0, 1) ? { text: `${a} × ${b} + ${c}`, answer: a * b + c } : { text: `${a} × ${b} − ${c}`, answer: a * b - c };
  },
];

export const MAX_LEVEL = levels.length;

export function generate(level: number, seed: number): QuickSum {
  const random = seededRandom(seed);
  return levels[level - 1]!((min, max) => between(min, max, random));
}

export const check = ({ answer }: QuickSum, given: number): boolean => given === answer;
