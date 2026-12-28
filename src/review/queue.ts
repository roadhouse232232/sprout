import { addDays, type Day } from './day.ts';

export interface Scheduled {
  questionId: string;
  dueDay: Day;
}

export const DEFAULT_REVIEW_LIMIT = 20;

export interface ReviewPlan {
  /** Questions to ask now, longest-waiting first. */
  now: string[];
  /** Due questions over the daily limit. They simply wait for another day. */
  waiting: number;
  /** The next 7 days. Questions over the limit count toward tomorrow. */
  coming: { day: Day; count: number }[];
}

export function planReviews(
  cards: readonly Scheduled[],
  options: { today: Day; answeredToday: number; limit: number; isActive: (questionId: string) => boolean },
): ReviewPlan {
  const { today, answeredToday, limit, isActive } = options;
  const active = cards.filter((card) => isActive(card.questionId));
  const due = active
    .filter((card) => card.dueDay <= today)
    .sort((a, b) => (a.dueDay < b.dueDay ? -1 : a.dueDay > b.dueDay ? 1 : 0));
  const room = Math.max(0, limit - answeredToday);
  const waiting = Math.max(0, due.length - room);
  return {
    now: due.slice(0, room).map((card) => card.questionId),
    waiting,
    coming: Array.from({ length: 7 }, (_, i) => {
      const day = addDays(today, i + 1);
      const count = active.filter((card) => card.dueDay === day).length;
      return { day, count: i === 0 ? count + waiting : count };
    }),
  };
}
