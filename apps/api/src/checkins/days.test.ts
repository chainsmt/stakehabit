import { expect, test } from 'vitest';
import { closedDays, openDay, startedDays } from './days.js';

const DAY = 86_400_000;
const start = Date.UTC(2026, 0, 1);
const schedule = {
  startAt: new Date(start),
  endAt: new Date(start + 3 * DAY),
  durationDays: 3,
};

test.each([
  ['before the start', -1, null, 0],
  ['at the start', 0, 0, 0],
  ['just before the first day closes', DAY - 1, 0, 0],
  ['when the first day closes', DAY, 1, 1],
  ['just before the end', 3 * DAY - 1, 2, 2],
  ['at the end', 3 * DAY, null, 3],
  ['long after the end', 30 * DAY, null, 3],
])('%s', (_, offset, open, closed) => {
  const now = new Date(start + offset);
  expect(openDay(schedule, now)).toBe(open);
  expect(closedDays(schedule, now)).toBe(closed);
});

test('has no days before the opponent joins', () => {
  const waiting = { startAt: null, endAt: null, durationDays: 3 };
  expect(openDay(waiting, new Date())).toBeNull();
  expect(closedDays(waiting, new Date())).toBe(0);
});

test('counts the days that have started', () => {
  const startAt = new Date('2026-12-29T00:00:00Z');
  const endAt = new Date('2026-12-31T00:00:00Z');
  const count = (now: string) =>
    startedDays({ startAt, endAt, durationDays: 2 }, new Date(now));
  expect(count('2026-12-28T23:59:59Z')).toBe(0);
  expect(count('2026-12-29T00:00:00Z')).toBe(1);
  expect(count('2026-12-30T00:00:00Z')).toBe(2);
  expect(count('2027-01-05T00:00:00Z')).toBe(2);
  expect(startedDays({ startAt: null, endAt: null, durationDays: 2 }, startAt)).toBe(0);
});
