import { expect, test } from 'vitest';
import type { Challenge, Side } from './api';
import { describeLead, describeOutcome, getOutcome, getRivals } from './duel';

const side = (name: string, successfulDays: number, address: string | null = name) =>
  ({
    name,
    address,
    isYou: name === 'Ada',
    successfulDays,
    days: [{ value: 1, note: '', success: true }],
  }) satisfies Side;

const challenge = (you: number, friend: number, changes: Partial<Challenge> = {}) =>
  ({
    status: 'settled',
    practice: false,
    token: 'XLM',
    stakeAmount: '100000000',
    creator: side('Deniz', friend),
    opponent: side('Ada', you),
    ...changes,
  }) as Challenge;

test('says who is ahead, from your side', () => {
  expect(describeLead(challenge(3, 2))).toBe('You are ahead by 1 day');
  expect(describeLead(challenge(1, 3))).toBe('Deniz is ahead by 2 days');
  expect(describeLead(challenge(2, 2))).toBe('You are level');
});

test('has an outcome only after the end', () => {
  expect(getOutcome(challenge(3, 2, { status: 'active' }))).toBeNull();
  expect(getOutcome(challenge(3, 2, { status: 'cancelled' }))).toBe('cancelled');
  expect(describeOutcome(challenge(3, 2))).toBe('You won 20 XLM.');
  expect(describeOutcome(challenge(2, 3))).toBe('Deniz won 20 XLM.');
  expect(describeOutcome(challenge(2, 2))).toContain('10 XLM back');
});

test('keeps a record against each friend', () => {
  const newest = challenge(3, 2, { id: 'newest' });
  const rivals = getRivals([
    challenge(0, 1, { creator: side('Mert', 1) }),
    newest,
    challenge(1, 4),
    challenge(2, 2),
    // None of these count.
    challenge(5, 0, { status: 'active' }),
    challenge(5, 0, { status: 'cancelled' }),
    challenge(5, 0, { practice: true }),
    challenge(5, 0, { creator: side('Closed account', 0, null) }),
  ]);
  expect(rivals).toEqual([
    { address: 'Deniz', name: 'Deniz', won: 1, lost: 1, tied: 1, last: newest },
    expect.objectContaining({ name: 'Mert', won: 0, lost: 1, tied: 0 }),
  ]);
});
