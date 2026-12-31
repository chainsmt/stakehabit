import { describe, expect, it, vi } from 'vitest';
import { retryLate } from './retry-late.js';

const TOO_LATE = 'AAAAAAAD4Gr////9AAAAAA==';
/** An invocation that ran and trapped. */
const FAILED = 'AAAAAAAD4Gr/////AAAAAQAAAAAAAAAY/////gAAAAA=';

describe('retryLate', () => {
  it('sends again when Stellar was not reached in time', async () => {
    const send = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error(`Submission failed: ${TOO_LATE}`))
      .mockResolvedValue('hash');
    await expect(retryLate(send, [0, 0])).resolves.toBe('hash');
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('gives up after the last delay', async () => {
    const send = vi.fn(() => Promise.reject(new Error(TOO_LATE)));
    await expect(retryLate(send, [0, 0])).rejects.toThrow(TOO_LATE);
    expect(send).toHaveBeenCalledTimes(3);
  });

  it.each([FAILED, 'AAAAnot a result at all here', 'Timed out'])(
    'does not repeat %s',
    async (message) => {
      const send = vi.fn(() => Promise.reject(new Error(message)));
      await expect(retryLate(send, [0])).rejects.toThrow(message);
      expect(send).toHaveBeenCalledTimes(1);
    },
  );
});
