import { expect, test } from 'vitest';
import { describeEvent } from './events.js';

const row = {
  participants: [
    { role: 'creator' as const, user: { name: 'Ada' } },
    { role: 'opponent' as const, user: { name: 'Deniz' } },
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
  ['result_submitted', { day: 0, success: true }, 'Day 1 recorded: target met'],
  ['challenge_settled', { creator_score: 2, opponent_score: 1 }, 'Pool paid to Ada'],
  ['challenge_settled', { creator_score: 0, opponent_score: 1 }, 'Pool paid to Deniz'],
  ['challenge_settled', { creator_score: 1, opponent_score: 1 }, 'Tie, both stakes returned'],
])('describes %s %j', (type, payload, text) => {
  expect(describe(type, payload)).toBe(text);
});
