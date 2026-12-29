import { expect, test } from 'vitest';
import { describeEvent } from './events.js';

const row = {
  participants: [
    { role: 'creator' as const, user: { name: 'Ada', wallet: { contractAddress: 'CA' } } },
    { role: 'opponent' as const, user: { name: 'Deniz', wallet: null } },
  ],
};
const describe = (type: string, payload: unknown = {}) =>
  describeEvent(
    { id: '1', txHash: 'ab', occurredAt: new Date(0), type, payload },
    row,
  ).text;

test.each([
  ['challenge_created', {}, 'Ada staked'],
  ['challenge_joined', {}, 'Deniz staked'],
  ['checked_in', { day: 1, actor: 'CA' }, 'Ada signed day 2'],
  ['result_submitted', { day: 0, success: true, actor: 'CA' }, 'Ada, day 1: target met'],
  ['result_submitted', { day: 1, success: false }, 'Day 2: target missed'],
  ['challenge_settled', { creator_score: 2, opponent_score: 1 }, 'Pool paid to Ada'],
  ['challenge_settled', { creator_score: 0, opponent_score: 1 }, 'Pool paid to Deniz'],
  ['challenge_settled', { creator_score: 1, opponent_score: 1 }, 'Tie, both stakes returned'],
])('describes %s %j', (type, payload, text) => {
  expect(describe(type, payload).en).toBe(text);
});

test('describes events in Turkish', () => {
  expect(describe('challenge_created').tr).toBe('Ada yatırdı');
  expect(
    describe('result_submitted', { day: 0, success: true, actor: 'CA' }).tr,
  ).toBe('Ada, 1. gün: hedef tuttu');
  expect(
    describe('challenge_settled', { creator_score: 0, opponent_score: 1 }).tr,
  ).toBe('Ortadaki paranın ödendiği kişi: Deniz');
});
