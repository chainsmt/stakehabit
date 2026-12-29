import { expect, test } from 'vitest';
import { getNotices, type NoticeInput } from './notices.js';

const DAY = 86_400_000;
const START = Date.parse('2026-12-01T00:00:00Z');
const at = (days: number) => new Date(START + days * DAY);

const challenge = (changes: Partial<NoticeInput> = {}): NoticeInput => ({
  title: 'Morning run',
  status: 'active',
  dailyTarget: 20,
  targetUnit: 'pages',
  durationDays: 2,
  joinDeadline: at(0),
  startAt: at(0),
  endAt: at(2),
  participants: [
    { userId: 'a', role: 'creator', successfulDays: 1, user: { name: 'Ada' } },
    { userId: 'd', role: 'opponent', successfulDays: 0, user: { name: 'Deniz' } },
  ],
  checkins: [],
  ...changes,
});
const kinds = (input: NoticeInput, now: Date) =>
  getNotices(input, now).map(({ userId, kind }) => `${userId} ${kind}`);

test('tells the creator that a friend joined', () => {
  const [notice] = getNotices(challenge(), at(0.5));
  expect(notice).toMatchObject({ userId: 'a', kind: 'joined' });
  expect(notice?.body).toEqual({
    en: 'Deniz joined your challenge.',
    tr: 'Deniz düellona katıldı.',
  });
});

test('reminds only people who miss the target, late in the day', () => {
  const input = challenge({
    checkins: [
      { userId: 'a', dayIndex: 1, measuredValue: 20 },
      { userId: 'd', dayIndex: 1, measuredValue: 5 },
    ],
  });
  expect(kinds(input, at(1.8))).toEqual(['a joined']);
  expect(kinds(input, at(1.95))).toEqual(['a joined', 'd reminder-1']);
  expect(getNotices(input, at(1.95))[1]?.body.en).toContain('15 pages to go');
  expect(getNotices(input, at(1.95))[1]?.body.tr).toContain('15 pages kaldı');
});

test('tells each side how a challenge ended', () => {
  const settled = challenge({ status: 'settled' });
  const bodies = getNotices(settled, at(2.1)).map(({ body }) => body.en);
  expect(bodies[0]).toContain('You won');
  expect(bodies[1]).toContain('Ada won');
  expect(getNotices(settled, at(5))).toEqual([]);
});

test('tells the creator about a refund only after the deadline', () => {
  const [creator] = challenge().participants;
  const cancelled = challenge({ status: 'cancelled', participants: [creator!] });
  expect(kinds(cancelled, at(0.1))).toEqual(['a expired']);
  expect(kinds(cancelled, at(-0.1))).toEqual([]);
});
