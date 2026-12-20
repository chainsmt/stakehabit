import { expect, test } from 'vitest';
import { toMovement } from './movements.js';

const creator = { role: 'creator', stakeAmount: 10n } as const;
const opponent = { role: 'opponent', stakeAmount: 10n } as const;
const event = (type: string, payload: unknown = {}) => ({ type, payload });

test.each([
  ['created', event('challenge_created'), { kind: 'stake', amount: -10n }, null],
  ['joined', event('challenge_joined'), null, { kind: 'stake', amount: -10n }],
  ['cancelled', event('challenge_cancelled'), { kind: 'refund', amount: 10n }, null],
  ['won by the creator', event('challenge_settled', { winner: 'A' }), { kind: 'win', amount: 20n }, null],
  ['won by the opponent', event('challenge_settled', { winner: 'B' }), null, { kind: 'win', amount: 20n }],
  ['tied', event('challenge_settled', { winner: null }), { kind: 'refund', amount: 10n }, { kind: 'refund', amount: 10n }],
  ['tied, without a winner field', event('challenge_settled'), { kind: 'refund', amount: 10n }, { kind: 'refund', amount: 10n }],
  ['result recorded', event('result_submitted'), null, null],
])('%s', (_, chainEvent, forCreator, forOpponent) => {
  expect(toMovement(chainEvent, creator, 'A')).toEqual(forCreator);
  expect(toMovement(chainEvent, opponent, 'B')).toEqual(forOpponent);
});
