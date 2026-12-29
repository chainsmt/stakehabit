import { expect, test } from 'vitest';
import { getScore, getStage, type Beat } from './showcase-stage';

const beat = (kind: Beat['kind'], rest: Partial<Beat> = {}): Beat => ({
  id: kind,
  step: 'stakes',
  kind,
  title: '',
  detail: '',
  ...rest,
});
const funded = [
  beat('wallet', { player: 'Ada' }),
  beat('money', { player: 'Ada', amount: 100 }),
];
const stake = beat('stake', { player: 'Ada', amount: 10 });

test('a flying stake is in neither place', () => {
  const stage = getStage([...funded, stake], true);
  expect(stage.players.Ada.balance).toBe(90);
  expect(stage.pool).toBe(0);
  expect(getStage([...funded, stake], false).pool).toBe(10);
});

test('the payout empties the pool into one wallet, or both after a tie', () => {
  const stakes = [stake, { ...stake, player: 'Deniz' as const }];
  const won = getStage([...stakes, beat('payout', { player: 'Deniz', amount: 20 })], false);
  expect([won.pool, won.players.Ada.balance, won.players.Deniz.balance]).toEqual([0, -10, 10]);
  const tie = getStage([...stakes, beat('payout', { amount: 20 })], false);
  expect([tie.pool, tie.players.Ada.balance, tie.players.Deniz.balance]).toEqual([0, 0, 0]);
});

test('only recorded days count', () => {
  const day = { player: 'Ada' as const, day: 1 };
  const reported = getStage([beat('checkin', { ...day, value: 25 })], false);
  expect(reported.players.Ada.days[1]).toEqual({ value: 25, success: null });
  expect(getScore(reported.players.Ada)).toBe(0);
  const recorded = getStage([beat('result', { ...day, success: true })], false);
  expect(getScore(recorded.players.Ada)).toBe(1);
});
