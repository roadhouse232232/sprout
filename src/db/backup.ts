import type { Backup, BackupData } from './backupFile';
import { db } from './db';

const LAST_BACKUP = 'lastBackupAt';

/** Reads every table at one moment, so the backup is consistent. */
export function readAllData(): Promise<BackupData> {
  return db.transaction('r', db.tables, async () => ({
    lessonProgress: await db.lessonProgress.toArray(),
    savedCards: await db.savedCards.toArray(),
    reviewCards: await db.reviewCards.toArray(),
    reviewLog: await db.reviewLog.toArray(),
    // The file has its own date, so this one would only be out of date.
    settings: await db.settings.where('key').notEqual(LAST_BACKUP).toArray(),
    gameState: await db.gameState.toArray(),
    gameRounds: await db.gameRounds.toArray(),
  }));
}

export async function recordBackup(createdAt: number): Promise<void> {
  await db.settings.put({ key: LAST_BACKUP, value: createdAt });
}

/** Replaces everything, or changes nothing: any error undoes the whole transaction. */
export function restoreBackup({ createdAt, data }: Backup): Promise<void> {
  return db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear();
    await db.lessonProgress.bulkAdd(data.lessonProgress);
    await db.savedCards.bulkAdd(data.savedCards);
    await db.reviewCards.bulkAdd(data.reviewCards);
    await db.reviewLog.bulkAdd(data.reviewLog);
    await db.settings.bulkAdd(data.settings);
    await db.gameState.bulkAdd(data.gameState);
    await db.gameRounds.bulkAdd(data.gameRounds);
    await recordBackup(createdAt);
  });
}

/** Empties this app's own database. Other apps at the same web address are never touched. */
export function resetApp(): Promise<void> {
  return db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) await table.clear();
  });
}

export async function getBackupStatus(): Promise<{ lastBackupAt?: number; lastProgressAt?: number }> {
  const [last, progress, saved, answer, round] = await Promise.all([
    db.settings.get(LAST_BACKUP),
    db.lessonProgress.toArray(),
    db.savedCards.orderBy('savedAt').last(),
    db.reviewLog.orderBy('id').last(),
    db.gameRounds.orderBy('id').last(),
  ]);
  const times = [
    ...progress.map((item) => item.completedAt ?? item.startedAt),
    ...(saved ? [saved.savedAt] : []),
    ...(answer ? [answer.answeredAt] : []),
    ...(round ? [round.playedAt] : []),
  ];
  return {
    lastBackupAt: typeof last?.value === 'number' ? last.value : undefined,
    lastProgressAt: times.length ? Math.max(...times) : undefined,
  };
}

/**
 * Asks the phone not to clear this app's storage, once there is a finished lesson to
 * protect. The phone may say no. Returns whether storage is protected.
 */
export async function protectStorage(): Promise<boolean> {
  if (!navigator.storage?.persisted) return false;
  if (await navigator.storage.persisted()) return true;
  const finished = await db.lessonProgress.filter((item) => item.status === 'done').count();
  return finished > 0 && navigator.storage.persist();
}
