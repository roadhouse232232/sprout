import { findQuestion, lessons } from '../lessons/library';
import { localDay } from '../review/day';
import { DEFAULT_REVIEW_LIMIT, planReviews, type ReviewPlan } from '../review/queue';
import { loadSchedule, type Rating, type ReviewState } from '../review/schedule';
import { db } from './db';

/**
 * Gives every active question in a finished lesson a place in review. Safe to run at
 * any time: it also covers lessons finished before review existed, and new questions.
 */
export async function addMissingReviewCards(): Promise<void> {
  const { newReviewState } = await loadSchedule();
  return db.transaction('rw', db.lessonProgress, db.reviewCards, async () => {
    const progress = await db.lessonProgress.toArray();
    const done = new Set(progress.filter((item) => item.status === 'done').map((item) => item.lessonId));
    const known = new Set(await db.reviewCards.toCollection().primaryKeys());
    const today = localDay();
    const missing = lessons
      .filter((lesson) => done.has(lesson.id))
      .flatMap((lesson) => lesson.questions)
      .filter((question) => !question.retired && !known.has(question.id));
    await db.reviewCards.bulkAdd(
      missing.map((question) => ({ questionId: question.id, ...newReviewState(today) })),
    );
  });
}

export async function getReviewPlan(): Promise<ReviewPlan & { total: number }> {
  const today = localDay();
  const [cards, answeredToday, limit] = await Promise.all([
    db.reviewCards.toArray(),
    db.reviewLog.where('day').equals(today).count(),
    db.settings.get('reviewLimit'),
  ]);
  const isActive = (id: string) => findQuestion(id) !== undefined;
  const plan = planReviews(cards, {
    today,
    answeredToday,
    limit: typeof limit?.value === 'number' ? limit.value : DEFAULT_REVIEW_LIMIT,
    isActive,
  });
  return { ...plan, total: cards.filter((card) => isActive(card.questionId)).length };
}

/** Enough to change a rating without rating the question twice. */
export interface SavedAnswer {
  logId: number;
  questionId: string;
  before: ReviewState;
}

/** Saves one answer. Returns nothing if the question is not due, so it can't count twice. */
export async function saveAnswer(questionId: string, rating: Rating): Promise<SavedAnswer | undefined> {
  const { rate } = await loadSchedule();
  return db.transaction('rw', db.reviewCards, db.reviewLog, async () => {
    const now = new Date();
    const today = localDay(now);
    const card = await db.reviewCards.get(questionId);
    if (!card || card.dueDay > today) return undefined;
    const { questionId: _, ...before } = card;
    await db.reviewCards.put({ questionId, ...rate(before, rating, today) });
    const logId = await db.reviewLog.add({ questionId, rating, answeredAt: now.getTime(), day: today });
    return { logId, questionId, before };
  });
}

/** Replaces the rating just given, for "I guessed". */
export async function changeRating(saved: SavedAnswer, rating: Rating): Promise<void> {
  const { rate } = await loadSchedule();
  return db.transaction('rw', db.reviewCards, db.reviewLog, async () => {
    const entry = await db.reviewLog.get(saved.logId);
    if (!entry) return;
    await db.reviewCards.put({ questionId: saved.questionId, ...rate(saved.before, rating, entry.day) });
    await db.reviewLog.update(saved.logId, { rating });
  });
}
