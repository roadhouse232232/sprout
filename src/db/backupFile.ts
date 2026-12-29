import * as z from 'zod/mini';
import type { GameRound, GameState, LessonProgress, ReviewCard, ReviewLogEntry, SavedCard, Setting } from './db';

// The app's security policy blocks generated code, so Zod must not try it.
z.config({ jitless: true });

/** Fixed forever, even if the app is renamed: old backup files contain it. */
const KIND = 'sprout-backup';
/**
 * Raise this when a table is added or changes shape, and teach `readBackup` to
 * convert files with the older number. Old backups must always stay readable.
 *
 * 1: lessons, saved cards, review and settings. 2: adds games.
 */
const FORMAT = 2;

export interface BackupData {
  lessonProgress: LessonProgress[];
  savedCards: SavedCard[];
  reviewCards: ReviewCard[];
  reviewLog: ReviewLogEntry[];
  settings: Setting[];
  gameState: GameState[];
  gameRounds: GameRound[];
}

export interface Backup {
  createdAt: number;
  data: BackupData;
}

export type BackupProblem = 'not-a-backup' | 'damaged' | 'newer';

export class BackupError extends Error {
  readonly problem: BackupProblem;
  constructor(problem: BackupProblem) {
    super(problem);
    this.problem = problem;
  }
}

const id = z.string().check(z.minLength(1));
const time = z.number().check(z.nonnegative());
const amount = z.number().check(z.nonnegative());
const day = z
  .string()
  .check(z.regex(/^\d{4}-\d{2}-\d{2}$/), z.refine((text) => !Number.isNaN(Date.parse(`${text}T00:00:00Z`))));

// Extra fields are allowed and kept. An unknown table is not, because it would be lost.
const format1 = {
  lessonProgress: z.array(
    z.looseObject({
      lessonId: id,
      status: z.enum(['in-progress', 'done']),
      lastCardId: id,
      startedAt: time,
      completedAt: z.optional(time),
    }),
  ),
  savedCards: z.array(z.looseObject({ lessonId: id, cardId: id, savedAt: time })),
  reviewCards: z.array(
    z.looseObject({
      questionId: id,
      dueDay: day,
      lastDay: z.nullable(day),
      stability: amount,
      stabilityFast: amount,
      difficulty: amount,
      state: amount,
      scheduleStatus: id,
      reps: amount,
      lapses: amount,
      scheduledDays: amount,
      learningStep: amount,
    }),
  ),
  reviewLog: z.array(
    z.looseObject({
      id: z.int().check(z.positive()),
      questionId: id,
      rating: z.enum(['again', 'hard', 'good']),
      answeredAt: time,
      day,
    }),
  ),
  settings: z.array(z.looseObject({ key: id, value: z.unknown() })),
};
const format2 = {
  ...format1,
  gameState: z.array(z.looseObject({ gameId: id, level: z.int().check(z.positive()), bestScore: amount })),
  gameRounds: z.array(
    z.looseObject({
      id: z.int().check(z.positive()),
      gameId: id,
      score: amount,
      accuracy: amount.check(z.maximum(1)),
      level: z.int().check(z.positive()),
      playedAt: time,
    }),
  ),
};

const headerSchema = z.looseObject({ kind: z.literal(KIND), format: z.int().check(z.positive()) });
const fileWith = <Tables extends z.core.$ZodLooseShape>(tables: Tables) =>
  z.looseObject({ createdAt: time, checksum: z.string(), data: z.strictObject(tables) });
const oldFile = fileWith(format1);
const currentFile = fileWith(format2);

async function checksum(data: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Checks a file completely. Throws a BackupError and never returns partial data. */
export async function readBackup(text: string): Promise<Backup> {
  let file: unknown;
  try {
    file = JSON.parse(text);
  } catch {
    // Half a Sprout backup is damaged. Anything else is simply the wrong file.
    throw new BackupError(text.includes(`"kind":"${KIND}"`) ? 'damaged' : 'not-a-backup');
  }
  const header = headerSchema.safeParse(file);
  if (!header.success) throw new BackupError('not-a-backup');
  if (header.data.format > FORMAT) throw new BackupError('newer');
  const isOld = header.data.format === 1;
  const { createdAt, checksum: expected, data } = file as Backup & { checksum: string };
  if (!(isOld ? oldFile : currentFile).safeParse(file).success || (await checksum(data)) !== expected) {
    throw new BackupError('damaged');
  }
  return { createdAt, data: isOld ? { ...data, gameState: [], gameRounds: [] } : data };
}

/** Makes the file's text, then reads it back, so a backup that can't be restored is never handed out. */
export async function writeBackup({ createdAt, data }: Backup): Promise<string> {
  const text = JSON.stringify({
    kind: KIND,
    format: FORMAT,
    appVersion: __APP_VERSION__,
    createdAt,
    checksum: await checksum(data),
    data,
  });
  await readBackup(text);
  return text;
}

const REMINDER_DAYS = 14;

/** With progress but no backup yet, the reminder shows straight away. */
export function needsBackup(options: { lastBackupAt?: number; lastProgressAt?: number; now: number }): boolean {
  const { lastBackupAt, lastProgressAt, now } = options;
  if (lastProgressAt === undefined) return false;
  if (lastBackupAt === undefined) return true;
  return lastProgressAt > lastBackupAt && now - lastBackupAt > REMINDER_DAYS * 86_400_000;
}
