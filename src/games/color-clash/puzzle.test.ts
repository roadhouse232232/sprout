import { describe, expect, it } from 'vitest';
import { forEverySeed } from '../testSeeds';
import { CARD, check, generate, type Ink, inks, MAX_LEVEL } from './puzzle';

forEverySeed(
  MAX_LEVEL,
  generate,
  (puzzle) => {
    const { ink, word, choices, buttonInks } = puzzle;
    expect(new Set(choices).size).toBe(choices.length);
    expect(choices).toContain(word);
    expect(choices.filter((choice) => check(puzzle, choice))).toEqual([ink]);
    if (buttonInks) choices.forEach((choice, i) => expect(buttonInks[i]).not.toBe(choice));
  },
  (level) => (level === 1 ? 9 : 16),
);

type Rgb = [number, number, number];
type Matrix = [Rgb, Rgb, Rgb];
const linear = (hex: string) =>
  [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
const apply = (m: Matrix, v: Rgb) => m.map((row) => Math.min(1, Math.max(0, row[0] * v[0] + row[1] * v[1] + row[2] * v[2]))) as Rgb;
const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const lab = ([r, g, b]: Rgb) => {
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505);
  const y = f(luminance([r, g, b]));
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};

// Complete color blindness of each kind, from Machado, Oliveira and Fernandes (2009).
const sight: Record<string, Matrix> = {
  'full color sight': [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};

describe('colors', () => {
  const names = Object.keys(inks) as Ink[];
  it.each(Object.keys(sight))('are easy to tell apart with %s', (kind) => {
    const seen = names.map((name) => lab(apply(sight[kind]!, linear(inks[name]))));
    const close = names.flatMap((a, i) =>
      names.slice(i + 1).flatMap((b, j) => {
        const distance = Math.hypot(...seen[i]!.map((value, k) => value - seen[i + 1 + j]![k]!));
        return distance < 25 ? [`${a} and ${b}: ${distance.toFixed(0)}`] : [];
      }),
    );
    expect(close).toEqual([]);
  });
  it('stand out from the card', () => {
    for (const name of names) {
      expect((luminance(linear(inks[name])) + 0.05) / (luminance(linear(CARD)) + 0.05), name).toBeGreaterThan(4.5);
    }
  });
});
