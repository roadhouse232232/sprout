import Dexie, { type EntityTable, type Table } from 'dexie';
import { STORAGE_PREFIX } from '../config';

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

class SproutDatabase extends Dexie {
  lessonProgress!: EntityTable<LessonProgress, 'lessonId'>;
  savedCards!: Table<SavedCard, [string, string]>;

  constructor() {
    super(`${STORAGE_PREFIX}db`);
    // Never edit a version that has shipped. Add this.version(2) and so on instead.
    this.version(1).stores({
      lessonProgress: 'lessonId',
      savedCards: '[lessonId+cardId], savedAt',
    });
  }
}

export const db = new SproutDatabase();
