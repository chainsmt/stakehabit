import { expect, test } from 'vitest';
import type { Challenge, Side } from './api';
import { summarize } from './summary';

const side = (isYou: boolean, successfulDays: number, value: number | null) =>
  ({
    name: isYou ? 'Ada' : 'Deniz',
    isYou,
    successfulDays,
    days: [{ value, note: '', success: null }],
  }) satisfies Side;

const challenge = (changes: Partial<Challenge>) =>
  ({
    status: 'open',
    token: 'XLM',
    stakeAmount: '100000000',
    durationDays: 1,
    startAt: new Date(1_000).toISOString(),
    endAt: new Date(2_000).toISOString(),
    creator: side(true, 0, null),
    opponent: null,
    ...changes,
  }) as Challenge;

test('adds up stakes and winnings per currency', () => {
  const summary = summarize(
    [
      challenge({}),
      challenge({ status: 'active', token: 'USDC', stakeAmount: '50000000' }),
      challenge({ status: 'cancelled' }),
      challenge({ status: 'settled', creator: side(true, 2, null), opponent: side(false, 1, null) }),
      challenge({ status: 'settled', creator: side(true, 1, null), opponent: side(false, 1, null) }),
      challenge({ status: 'settled', creator: side(false, 3, null), opponent: side(true, 1, null) }),
    ],
    0,
  );
  expect(summary).toMatchObject({
    active: 1,
    staked: '10 XLM and 5 USDC',
    won: '20 XLM',
    today: [],
  });
});

test("shows your own value for today, also as the opponent", () => {
  const joined = challenge({
    status: 'active',
    creator: side(false, 0, 7),
    opponent: side(true, 0, 12),
  });
  expect(summarize([joined], 1_500).today).toEqual([
    { challenge: joined, value: 12, closesAt: 2_000 },
  ]);
});
