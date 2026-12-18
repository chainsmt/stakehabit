import { expect, test } from 'vitest';
import { closedDays, openDay } from './days.js';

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
