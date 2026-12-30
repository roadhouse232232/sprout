import { expect, it } from 'vitest';
import { mirrorShapes } from '../shapes';
import { forEverySeed } from '../testSeeds';
import { check, generate, MAX_LEVEL } from './puzzle';

forEverySeed(
  MAX_LEVEL,
  generate,
  (puzzle) => {
    const { kind, size, figures, odd } = puzzle;
    expect(figures).toHaveLength(size * size);
    // In mirror puzzles every shape is turned at random, so a turn doesn't count there.
    const looks = figures.map(({ shape, turn = 0, mirrored = false }) => `${shape} ${kind === 'mirror' ? mirrored : turn % 360}`);
    const alone = looks.flatMap((look, i) => (looks.filter((other) => other === look).length === 1 ? [i] : []));
    expect(new Set(looks).size).toBe(2);
    expect(alone).toEqual([odd]);
    expect(figures.flatMap((_, i) => (check(puzzle, i) ? [i] : []))).toEqual([odd]);
  },
  (level) => (level === 3 ? 50 : level === 5 ? 90 : level === 7 ? 140 : 400),
);

it('no turn makes a mirror shape look like its mirror image', () => {
  const normal = (points: number[][]) => {
    const [left, top] = [0, 1].map((axis) => Math.min(...points.map((point) => point[axis]!))) as [number, number];
    return points.map(([x, y]) => `${x! - left},${y! - top}`).sort().join(' ');
  };
  for (const [name, corners] of Object.entries(mirrorShapes)) {
    const mirrored = normal(corners.map(([x, y]) => [-x, y]));
    let turned: number[][] = corners.map(([x, y]) => [x, y]);
    for (let i = 0; i < 4; i++) {
      expect(normal(turned), name).not.toBe(mirrored);
      turned = turned.map(([x, y]) => [-y!, x!]);
    }
  }
});
