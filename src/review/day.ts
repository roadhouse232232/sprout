/** A calendar day on the phone, such as "2027-03-14". Sorts correctly as text. */
export type Day = string;

const DAY_MS = 86_400_000;
const pad = (value: number, length: number) => String(value).padStart(length, '0');

/** The phone's local date, whatever the time zone. */
export function localDay(date: Date = new Date()): Day {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

/**
 * The same calendar day at midnight UTC. UTC has no clock changes, so days counted
 * this way are always exactly 24 hours.
 */
export function dayToUtc(day: Day): Date {
  return new Date(`${day}T00:00:00.000Z`);
}

export function addDays(day: Day, count: number): Day {
  return new Date(dayToUtc(day).getTime() + count * DAY_MS).toISOString().slice(0, 10);
}
