import type { ComponentType } from 'react';

export type Area = 'Memory' | 'Focus' | 'Math' | 'Logic';

export interface PlayProps<Puzzle, Answer> {
  puzzle: Puzzle;
  /** Undefined until the puzzle is answered. Then the game shows what was right. */
  right: boolean | undefined;
  /** Call once per puzzle. */
  onAnswer: (answer: Answer) => void;
}

/** What every game provides. The shared round screen does the rest. */
export interface Game<Puzzle, Answer> {
  /** Permanent: saved levels and scores use it. */
  id: string;
  title: string;
  area: Area;
  /** Short steps, shown before the first round and while paused. */
  howTo: readonly string[];
  maxLevel: number;
  /** Always gives the same puzzle for the same level and seed. */
  generate: (level: number, seed: number) => Puzzle;
  check: (puzzle: Puzzle, answer: Answer) => boolean;
  score: (result: readonly PuzzleResult[]) => number;
  /** How long the answer stays on screen before the next puzzle. The defaults suit most games. */
  pauseMs?: { right?: number; wrong?: number };
  Play: ComponentType<PlayProps<Puzzle, Answer>>;
}

export interface PuzzleResult {
  level: number;
  right: boolean;
}

export const ROUND_SECONDS = 75;
const RIGHT_ANSWERS_TO_LEVEL_UP = 3;

export interface Round {
  level: number;
  /** Right answers in a row since the level last changed. */
  streak: number;
  results: readonly PuzzleResult[];
}

export const startRound = (level: number, maxLevel: number): Round => ({
  level: Math.min(Math.max(Math.trunc(level) || 1, 1), maxLevel),
  streak: 0,
  results: [],
});

/** Up a level after 3 right in a row, down a level after a miss. */
export function addAnswer(round: Round, right: boolean, maxLevel: number): Round {
  const results = [...round.results, { level: round.level, right }];
  if (!right) return { level: Math.max(1, round.level - 1), streak: 0, results };
  const streak = round.streak + 1;
  if (streak < RIGHT_ANSWERS_TO_LEVEL_UP) return { level: round.level, streak, results };
  return { level: Math.min(maxLevel, round.level + 1), streak: 0, results };
}

/** Ten points per level for each right answer. */
export const levelPoints = (results: readonly PuzzleResult[]): number =>
  results.reduce((total, { level, right }) => total + (right ? 10 * level : 0), 0);

/** From 0 to 1. */
export const accuracy = (results: readonly PuzzleResult[]): number =>
  results.length ? results.filter((result) => result.right).length / results.length : 0;
