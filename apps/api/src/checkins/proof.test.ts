import { expect, test } from 'vitest';
import { hashNumber, newSalt } from './proof.js';

const day = { inviteHash: 'ab', address: 'CA', day: 0 };

test('makes the hash that the browser recomputes', () => {
  // Fixed, because recorded days on Stellar depend on it.
  expect(hashNumber(day, 25, 'salt')).toBe(
    '3543e7c826c39c46ab2663adbfb40f829270a4d16f0b8aa8897e351e81a08a9e',
  );
});

test('depends on the day, the number, and the salt', () => {
  const hashes = [
    hashNumber(day, 25, 'salt'),
    hashNumber({ ...day, day: 1 }, 25, 'salt'),
    hashNumber(day, 26, 'salt'),
    hashNumber(day, null, 'salt'),
    hashNumber(day, 25, newSalt()),
  ];
  expect(new Set(hashes).size).toBe(hashes.length);
});
