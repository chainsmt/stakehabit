import { expect, test } from 'vitest';
import { countChoices } from './results.js';

test('starts at zero for every choice', () => {
  expect(countChoices([])).toEqual({
    duel: 0,
    deposit: 0,
    neither: 0,
    total: 0,
  });
});

test('adds up the answers', () => {
  expect(
    countChoices([
      { choice: 'duel', count: 3 },
      { choice: 'neither', count: 2 },
    ]),
  ).toEqual({ duel: 3, deposit: 0, neither: 2, total: 5 });
});
