import { DefaultScheduler, Rating as Grade } from 'ts-fsrs';
import { addDays, type Day, dayToUtc } from './day.ts';

export type Rating = 'again' | 'hard' | 'good';

const TARGET_RETENTION = 0.9;

const createScheduler = () =>
  DefaultScheduler({
    // Fixed on purpose: another version cannot read this one's saved state.
    version: 'FSRS-7',
    desiredRetention: TARGET_RETENTION,
    // This app works in whole days. A missed question returns in the same session instead.
    enableShortTerm: false,
    enableFuzz: false,
  });
type Scheduler = Awaited<ReturnType<typeof createScheduler>>;
type FsrsCard = ReturnType<Scheduler['newCard']>;

/** What is saved for each question. Plain values only, so it survives a JSON backup. */
export type ReviewState = Omit<FsrsCard, 'cardId' | 'dueAt' | 'lastReviewAt'> & {
  dueDay: Day;
  lastDay: Day | null;
};

const grades = { again: Grade.Again, hard: Grade.Hard, good: Grade.Good } as const;

function toState(card: FsrsCard, dueDay: Day, lastDay: Day | null): ReviewState {
  const { cardId: _id, dueAt: _due, lastReviewAt: _last, ...rest } = card;
  return { ...rest, dueDay, lastDay };
}

export interface Schedule {
  newReviewState(today: Day): ReviewState;
  /** Works out when to ask next. Always at least one day later. */
  rate(state: ReviewState, rating: Rating, today: Day): ReviewState;
}

function createSchedule(scheduler: Scheduler): Schedule {
  return {
    newReviewState: (today) => toState(scheduler.newCard({ now: dayToUtc(today) }), today, null),
    rate(state, rating, today) {
      const { dueDay, lastDay, ...rest } = state;
      // Flying west can make today earlier than the last review day. Never count backward.
      const day = lastDay !== null && lastDay > today ? lastDay : today;
      const { card } = scheduler.review({
        card: {
          ...rest,
          cardId: 'sprout',
          dueAt: dayToUtc(dueDay),
          lastReviewAt: lastDay === null ? null : dayToUtc(lastDay),
        } as FsrsCard,
        grade: grades[rating],
        now: dayToUtc(day),
      });
      return toState(card, addDays(day, Math.max(1, Math.round(card.scheduledDays))), day);
    },
  };
}

let loading: Promise<Schedule> | undefined;

/**
 * Loads the review model once. It lives in its own file, so the app must never wait
 * for this before starting. Call it before opening a database transaction, not inside.
 */
export function loadSchedule(): Promise<Schedule> {
  loading ??= createScheduler()
    .then(createSchedule)
    .catch((error: unknown) => {
      loading = undefined; // Lets the next call try again.
      throw error;
    });
  return loading;
}
