import { expect, test } from 'vitest';
import type { Terms } from './api';
import { formatDuration, getOpenDay } from './describe';

const start = Date.UTC(2026, 0, 1);
const terms = {
  status: 'active',
  startAt: new Date(start).toISOString(),
  endAt: new Date(start + 200).toISOString(),
  durationDays: 2,
} as Terms;

test.each([
  [-1, null],
  [0, { index: 0, closesAt: start + 100 }],
  [100, { index: 1, closesAt: start + 200 }],
  [200, null],
])('at %i ms', (offset, day) => {
  expect(getOpenDay(terms, start + offset)).toEqual(day);
});

test('has no open day unless the challenge is active', () => {
  expect(getOpenDay({ ...terms, status: 'settled' }, start)).toBeNull();
});

test.each([
  [-5, '0 seconds'],
  [1, '1 second'],
  [61_000, '1 minute 1 second'],
  [3_600_000, '1 hour'],
  [2 * 86_400_000 + 3 * 3_600_000 + 59_000, '2 days 3 hours'],
])('formats %i ms', (ms, text) => {
  expect(formatDuration(ms)).toBe(text);
});
