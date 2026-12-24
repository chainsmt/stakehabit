import { expect, test } from 'vitest';
import type { Challenge, Side } from './api';
import { getStats } from './stats';

const side = (isYou: boolean, results: (boolean | null)[]): Side => ({
  name: isYou ? 'Ada' : 'Deniz',
  isYou,
  successfulDays: results.filter(Boolean).length,
  days: results.map((success) => ({ value: null, note: '', success })),
});
const challenge = (
  status: Challenge['status'],
  creator: Side,
  opponent: Side | null,
) => ({ status, creator, opponent }) as Challenge;

test('counts outcomes, days, and the best streak within a challenge', () => {
  const stats = getStats([
    challenge('settled', side(true, [true, true, false]), side(false, [true, false, false])),
    challenge('settled', side(false, [true]), side(true, [false])),
    challenge('settled', side(true, [true]), side(false, [true])),
    challenge('active', side(true, [true, null]), side(false, [true, null])),
    challenge('open', side(true, [null]), null),
  ]);
  expect(stats).toEqual({
    won: 1,
    tied: 1,
    lost: 1,
    successfulDays: 4,
    recordedDays: 6,
    bestStreak: 2,
  });
});
