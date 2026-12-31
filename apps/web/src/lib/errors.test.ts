import { describe, expect, it } from 'vitest';
import { describeError } from './errors';

const TRY_AGAIN = 'Stellar did not accept this. Wait a few seconds and try again.';

describe('describeError', () => {
  it.each([
    'Transaction simulation failed: "HostError: Error(Storage, MissingValue)"',
    '{"status":"ERROR","code":-32600}',
    'Transaction failed: txBAD_SEQ',
    // Seen by a tester: the relayer's transaction came too late.
    'AAAAAAAD4Gr////9AAAAAA==',
  ])('does not show %s', (message) =>
    expect(describeError(new Error(message))).toBe(TRY_AGAIN));

  it('keeps an unknown contract code short', () =>
    expect(describeError(new Error('HostError: Error(Contract, #77)'))).toBe(`${TRY_AGAIN} (code 77)`));

  it('explains a known contract code', () =>
    expect(describeError(new Error('HostError: Error(Contract, #11)'))).toBe('This invitation has expired.'));

  it.each(['Your wallet does not have enough XLM for this. Add XLM in Wallet first.', 'A name is required'])(
    'keeps %s',
    (message) => expect(describeError(new Error(message))).toBe(message),
  );
});
