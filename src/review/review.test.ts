import { afterEach, describe, expect, it, vi } from 'vitest';
import { shuffleAway } from '../lessons/questions/shuffle';
import { addDays, type Day, dayToUtc, localDay } from './day';
import { planReviews } from './queue';
import { loadSchedule, type Rating } from './schedule';

const { newReviewState, rate } = await loadSchedule();

const realZone = process.env.TZ;
afterEach(() => {
  vi.useRealTimers();
  if (realZone === undefined) delete process.env.TZ;
  else process.env.TZ = realZone;
});
function clock(zone: string, time: string) {
  process.env.TZ = zone;
  vi.useFakeTimers({ now: new Date(time), toFake: ['Date'] });
}
const gap = (from: Day, to: Day) => (dayToUtc(to).getTime() - dayToUtc(from).getTime()) / 86_400_000;

/** Answers a question each time it comes due and returns the gaps in days. */
function gaps(ratings: Rating[], start: Day = '2027-01-04') {
  let state = newReviewState(start);
  return ratings.map((rating) => {
    const today = state.dueDay;
    state = rate(state, rating, today);
    return gap(today, state.dueDay);
  });
}

describe('local days', () => {
  it('follows the phone, not UTC', () => {
    clock('America/New_York', '2027-01-05T03:30:00Z');
    expect(localDay()).toBe('2027-01-04');
    process.env.TZ = 'Pacific/Auckland';
    expect(localDay()).toBe('2027-01-05');
  });
  it('changes exactly at local midnight on both clock-change days', () => {
    // New York: clocks go forward on 14 March 2027 and back on 7 November 2027.
    for (const [time, day] of [
      ['2027-03-14T04:59:59Z', '2027-03-13'],
      ['2027-03-14T05:00:00Z', '2027-03-14'],
      ['2027-03-15T03:59:59Z', '2027-03-14'],
      ['2027-03-15T04:00:00Z', '2027-03-15'],
      ['2027-11-08T04:59:59Z', '2027-11-07'],
      ['2027-11-08T05:00:00Z', '2027-11-08'],
    ] as const) {
      clock('America/New_York', time);
      expect(localDay(), time).toBe(day);
    }
  });
  it('adds days across clock changes, month ends and leap years', () => {
    expect(addDays('2027-03-13', 2)).toBe('2027-03-15');
    expect(addDays('2027-12-31', 1)).toBe('2028-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
  });
});

describe('schedule', () => {
  it('spaces right answers further and further apart', () => {
    const days = gaps(['good', 'good', 'good', 'good', 'good']);
    for (let i = 1; i < days.length; i++) expect(days[i]).toBeGreaterThan(days[i - 1]!);
  });
  it('brings a wrong answer back sooner, at any stage', () => {
    for (const before of [0, 1, 2, 3]) {
      const history = Array<Rating>(before).fill('good');
      const last = (rating: Rating) => gaps([...history, rating]).at(-1)!;
      expect(last('again')).toBeLessThan(last('good'));
      expect(last('again')).toBeLessThanOrEqual(3);
      expect(last('hard')).toBeLessThan(last('good'));
      expect(last('hard')).toBeGreaterThanOrEqual(last('again'));
    }
  });
  it('never asks again on the same day', () => {
    for (const days of gaps(['again', 'again', 'hard', 'again', 'good'])) expect(days).toBeGreaterThanOrEqual(1);
  });
  it('gives the same gaps across a clock change', () => {
    expect(gaps(['good', 'good', 'good'], '2027-03-12')).toEqual(gaps(['good', 'good', 'good']));
  });
  it('copes with the date moving back after a flight west', () => {
    const first = rate(newReviewState('2027-01-05'), 'again', '2027-01-05');
    expect(rate(first, 'good', '2027-01-04').dueDay > '2027-01-05').toBe(true);
  });
  it('survives a JSON backup', () => {
    const state = rate(newReviewState('2027-01-05'), 'good', '2027-01-05');
    const restored = JSON.parse(JSON.stringify(state));
    expect(restored).toEqual(state);
    expect(rate(restored, 'good', state.dueDay)).toEqual(rate(state, 'good', state.dueDay));
  });
});

describe('daily plan', () => {
  const cards = (count: number, dueDay: Day) =>
    Array.from({ length: count }, (_, i) => ({ questionId: `${dueDay}#${i}`, dueDay }));
  const options = { today: '2027-01-10', answeredToday: 0, limit: 20, isActive: () => true };

  it('stops at the limit, oldest first, and rolls the rest over', () => {
    const all = [...cards(15, '2027-01-10'), ...cards(10, '2027-01-02'), ...cards(2, '2027-01-11')];
    const plan = planReviews(all, options);
    expect(plan.now).toHaveLength(20);
    expect(plan.now.slice(0, 10).every((id) => id.startsWith('2027-01-02'))).toBe(true);
    expect(plan.waiting).toBe(5);
    expect(plan.coming[0]).toEqual({ day: '2027-01-11', count: 7 });
    expect(plan.coming).toHaveLength(7);
  });
  it('counts answers already given today', () => {
    expect(planReviews(cards(25, '2027-01-10'), { ...options, answeredToday: 18 }).now).toHaveLength(2);
    expect(planReviews(cards(25, '2027-01-10'), { ...options, answeredToday: 30 }).now).toEqual([]);
  });
  it('leaves out retired questions', () => {
    const plan = planReviews(cards(3, '2027-01-10'), { ...options, isActive: (id) => !id.endsWith('#1') });
    expect(plan.now).toEqual(['2027-01-10#0', '2027-01-10#2']);
  });
});

it('order questions never start in the right order', () => {
  for (let i = 0; i < 500; i++) {
    const mixed = shuffleAway(['a', 'b', 'c']);
    expect(mixed).not.toEqual(['a', 'b', 'c']);
    expect([...mixed].sort()).toEqual(['a', 'b', 'c']);
  }
});
