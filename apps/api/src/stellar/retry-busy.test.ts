import { expect, test, vi } from 'vitest';
import { retryBusy } from './retry-busy.js';

const busy = { code: -32004, message: 'preflight queue full; retry later' };

test('repeats a read while the server is busy', async () => {
  const read = vi.fn().mockRejectedValueOnce(busy).mockResolvedValue('answer');
  await expect(retryBusy(read, [0, 0])).resolves.toBe('answer');
  expect(read).toHaveBeenCalledTimes(2);
});

test('gives up in the end, and at once on other errors', async () => {
  const read = vi.fn().mockRejectedValue(busy);
  await expect(retryBusy(read, [0, 0])).rejects.toBe(busy);
  expect(read).toHaveBeenCalledTimes(3);

  const broken = vi.fn().mockRejectedValue(new Error('broken'));
  await expect(retryBusy(broken, [0, 0])).rejects.toThrow('broken');
  expect(broken).toHaveBeenCalledTimes(1);
});
