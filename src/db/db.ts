import Dexie, { type EntityTable, type Table } from 'dexie';
import { STORAGE_PREFIX } from '../config';
import type { Day } from '../review/day';
import type { Rating, ReviewState } from '../review/schedule';

export interface LessonProgress {
  lessonId: string;
  status: 'in-progress' | 'done';
  lastCardId: string;
  startedAt: number;
  completedAt?: number;
}

export interface SavedCard {
  lessonId: string;
  cardId: string;
  savedAt: number;
}

export interface ReviewCard extends ReviewState {
  questionId: string;
}

/** One entry per scheduled answer. Second tries in the same session are not logged. */
export interface ReviewLogEntry {
  id: number;
  questionId: string;
  rating: Rating;
  answeredAt: number;
  /** The phone's local date when it was answered. */
  day: Day;
}

export interface GameState {
  gameId: string;
  level: number;
  bestScore: number;
}

/** One entry per finished round. */
export interface GameRound {
  id: number;
  gameId: string;
  score: number;
  /** From 0 to 1. */
  accuracy: number;
  /** The level reached by the end of the round. */
  level: number;
  playedAt: number;
}

export interface Setting {
  key: string;
  value: unknown;
}

class SproutDatabase extends Dexie {
  lessonProgress!: EntityTable<LessonProgress, 'lessonId'>;
  savedCards!: Table<SavedCard, [string, string]>;
  reviewCards!: EntityTable<ReviewCard, 'questionId'>;
  reviewLog!: EntityTable<ReviewLogEntry, 'id'>;
  settings!: EntityTable<Setting, 'key'>;
  gameState!: EntityTable<GameState, 'gameId'>;
  gameRounds!: EntityTable<GameRound, 'id'>;

  constructor() {
    super(`${STORAGE_PREFIX}db`);
    // Never edit a version that has shipped. Add a new version instead.
    this.version(1).stores({
      lessonProgress: 'lessonId',
      savedCards: '[lessonId+cardId], savedAt',
    });
    // Only new tables. Everything from version 1 carries over untouched.
    this.version(2).stores({
      reviewCards: 'questionId, dueDay',
      reviewLog: '++id, questionId, day',
      settings: 'key',
    });
    // Only new tables again.
    this.version(3).stores({
      gameState: 'gameId',
      gameRounds: '++id, gameId, playedAt',
    });
  }
}

export const db = new SproutDatabase();
