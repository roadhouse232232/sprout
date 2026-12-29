import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadSchedule } from '../review/schedule';
import { type BackupData, BackupError, needsBackup, readBackup, writeBackup } from './backupFile';
import { db } from './db';

const { newReviewState, rate } = await loadSchedule();
const fresh = newReviewState('2027-01-04');
const data: BackupData = {
  lessonProgress: [
    { lessonId: 'a', status: 'done', lastCardId: 'c9', startedAt: 1, completedAt: 2 },
    { lessonId: 'b', status: 'in-progress', lastCardId: 'c2', startedAt: 3 },
  ],
  savedCards: [{ lessonId: 'a', cardId: 'c4', savedAt: 4 }],
  reviewCards: [
    { questionId: 'a-q1', ...fresh },
    { questionId: 'a-q2', ...rate(rate(fresh, 'good', '2027-01-04'), 'again', '2027-01-09') },
  ],
  reviewLog: [{ id: 7, questionId: 'a-q2', rating: 'good', answeredAt: 5, day: '2027-01-04' }],
  settings: [{ key: 'reviewLimit', value: 12 }],
  gameState: [{ gameId: 'grid-recall', level: 3, bestScore: 140 }],
  gameRounds: [{ id: 4, gameId: 'grid-recall', score: 140, accuracy: 0.75, level: 3, playedAt: 6 }],
};
const file = await writeBackup({ createdAt: 1000, data });
const problem = (text: string) =>
  readBackup(text).then(
    () => 'accepted',
    (error) => (error instanceof BackupError ? error.problem : error),
  );
const changed = (change: (value: any) => void) => {
  const value = JSON.parse(file);
  change(value);
  return JSON.stringify(value);
};

describe('backup file', () => {
  it('gives back identical data', async () => {
    expect(await readBackup(file)).toEqual({ createdAt: 1000, data });
  });
  it('covers every table, so a new one cannot be forgotten', () => {
    expect(Object.keys(data).sort()).toEqual(db.tables.map((table) => table.name).sort());
  });
  it('works for an empty app', async () => {
    const empty = { lessonProgress: [], savedCards: [], reviewCards: [], reviewLog: [], settings: [], gameState: [], gameRounds: [] };
    expect((await readBackup(await writeBackup({ createdAt: 1, data: empty }))).data).toEqual(empty);
  });
  it('reads a real backup from before there were games', async () => {
    const old = readFileSync(new URL('fixtures/backup-format-1.json', import.meta.url), 'utf8');
    const { data: read } = await readBackup(old);
    expect(read).toEqual({ ...JSON.parse(old).data, gameState: [], gameRounds: [] });
    expect([read.lessonProgress.length, read.savedCards.length, read.reviewCards.length, read.reviewLog.length]).toEqual([1, 1, 3, 2]);
    expect((await readBackup(await writeBackup({ createdAt: 1, data: read }))).data).toEqual(read);
    expect(await problem(old.replace('"format":1', '"format":2'))).toBe('damaged');
    expect(await problem(old.replace('"format":1', '"format":0'))).toBe('not-a-backup');
  });
  it('refuses a file cut off at any point', async () => {
    for (let length = 0; length < file.length; length += 7) {
      expect(['damaged', 'not-a-backup'], `${length}`).toContain(await problem(file.slice(0, length)));
    }
    expect(await problem(file.slice(0, -1))).toBe('damaged');
  });
  it('refuses believable data that was changed', async () => {
    expect(await problem(changed((f) => (f.data.reviewCards[1].stability += 1)))).toBe('damaged');
    expect(await problem(changed((f) => f.data.savedCards.pop()))).toBe('damaged');
    expect(await problem(changed((f) => delete f.checksum))).toBe('damaged');
    expect(await problem(changed((f) => delete f.data))).toBe('damaged');
    expect(await problem(changed((f) => delete f.createdAt))).toBe('damaged');
  });
  it('refuses other files and backups from a newer version', async () => {
    for (const text of ['', 'hello', 'null', '[]', '{}', '{"kind":"other","format":1}']) {
      expect(await problem(text), text).toBe('not-a-backup');
    }
    expect(await problem(changed((f) => (f.format = 3)))).toBe('newer');
  });
  it('never hands out a backup that could not be restored', async () => {
    const broken = structuredClone(data);
    broken.reviewCards[0]!.stability = Number.NaN;
    await expect(writeBackup({ createdAt: 1, data: broken })).rejects.toThrow('damaged');
    const badDay = structuredClone(data);
    badDay.reviewCards[0]!.dueDay = '2027-13-45';
    await expect(writeBackup({ createdAt: 1, data: badDay })).rejects.toThrow('damaged');
  });
});

describe('backup reminder', () => {
  const DAY = 86_400_000;
  it('waits for something worth backing up', () => {
    expect(needsBackup({ now: 100 * DAY })).toBe(false);
    expect(needsBackup({ now: 100 * DAY, lastProgressAt: 100 * DAY })).toBe(true);
  });
  it('needs both more than 14 days and new progress', () => {
    const lastBackupAt = 10 * DAY;
    expect(needsBackup({ now: 24 * DAY, lastBackupAt, lastProgressAt: 12 * DAY })).toBe(false);
    expect(needsBackup({ now: 24 * DAY + 1, lastBackupAt, lastProgressAt: 12 * DAY })).toBe(true);
    expect(needsBackup({ now: 90 * DAY, lastBackupAt, lastProgressAt: 9 * DAY })).toBe(false);
  });
});
