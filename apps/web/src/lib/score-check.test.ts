import { createHash } from 'node:crypto';
import { expect, test } from 'vitest';
import type { Day, Side } from './api';
import { checkScore, type ChainResult } from './score-check';

const TARGET = 20n;
/** Like hashNumber in the API. */
const hash = (address: string, day: number, value: number | null) =>
  createHash('sha256')
    .update(JSON.stringify(['ab', address, day, value, 'salt']))
    .digest('hex');
const day = (value: number | null): Day => ({
  value,
  note: '',
  success: value !== null && value >= 20,
  salt: 'salt',
});
const side = (name: string, days: Day[], address: string | null = name): Side => ({
  name,
  address,
  isYou: false,
  successfulDays: 0,
  days,
});
const open: Day = { value: 5, note: '', success: null, salt: null };

const chain = (values: Record<string, (number | null)[]>) =>
  async (address: string, index: number): Promise<ChainResult | null> => {
    const value = values[address]?.[index];
    if (value === undefined) return null;
    return { success: value !== null && value >= 20, proofHash: hash(address, index, value) };
  };

test('accepts results that match, and leaves open days out', async () => {
  const challenge = {
    inviteHash: 'ab',
    creator: side('Ada', [day(25), day(null), open]),
    opponent: side('Deniz', [day(20), day(19), open]),
  };
  expect(
    await checkScore(challenge, TARGET, chain({ Ada: [25, null], Deniz: [20, 19] })),
  ).toEqual({ matching: 4, wrong: [], skipped: 0 });
});

test('finds a changed number, a changed result, and a missing one', async () => {
  const challenge = {
    inviteHash: 'ab',
    creator: side('Ada', [day(25), { ...day(12), success: true }]),
    opponent: side('Deniz', [day(20)]),
  };
  expect(
    await checkScore(challenge, TARGET, chain({ Ada: [24, 12] })),
  ).toEqual({
    matching: 0,
    wrong: ['Ada, day 1', 'Ada, day 2', 'Deniz, day 1'],
    skipped: 0,
  });
});

test('skips players who closed their account', async () => {
  const challenge = {
    inviteHash: 'ab',
    creator: side('Ada', [day(25)]),
    opponent: side('Someone', [{ ...day(null), salt: null }], null),
  };
  expect(
    await checkScore(challenge, TARGET, chain({ Ada: [25] })),
  ).toEqual({ matching: 1, wrong: [], skipped: 1 });
});

test('a day without a signature is missed, and nothing else', async () => {
  const unsigned: Day = { value: null, note: '', success: false, salt: null };
  const challenge = {
    inviteHash: 'ab',
    creator: side('Ada', [unsigned, { ...unsigned, value: 25, success: true }]),
    opponent: side('Deniz', [unsigned]),
  };
  const read = async (address: string) => ({
    success: false,
    // Deniz signed something, but the page does not know the number.
    proofHash: address === 'Deniz' ? 'ff' : '0'.repeat(64),
  });
  expect(await checkScore(challenge, TARGET, read)).toEqual({
    matching: 1,
    wrong: ['Ada, day 2'],
    skipped: 1,
  });
});
