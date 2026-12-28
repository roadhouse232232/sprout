import { db } from './db';

/** Remembers the place in a lesson. A finished lesson stays finished when reread. */
export function savePlace(lessonId: string, cardId: string): Promise<void> {
  return db.transaction('rw', db.lessonProgress, async () => {
    const existing = await db.lessonProgress.get(lessonId);
    if (existing?.status === 'done') return;
    await db.lessonProgress.put({
      lessonId,
      status: 'in-progress',
      lastCardId: cardId,
      startedAt: existing?.startedAt ?? Date.now(),
    });
  });
}

export function finishLesson(lessonId: string, cardId: string): Promise<void> {
  return db.transaction('rw', db.lessonProgress, async () => {
    const existing = await db.lessonProgress.get(lessonId);
    const now = Date.now();
    await db.lessonProgress.put({
      lessonId,
      status: 'done',
      lastCardId: cardId,
      startedAt: existing?.startedAt ?? now,
      completedAt: existing?.completedAt ?? now,
    });
  });
}

export function toggleSaved(lessonId: string, cardId: string): Promise<void> {
  return db.transaction('rw', db.savedCards, async () => {
    if (await db.savedCards.get([lessonId, cardId])) await db.savedCards.delete([lessonId, cardId]);
    else await db.savedCards.put({ lessonId, cardId, savedAt: Date.now() });
  });
}
