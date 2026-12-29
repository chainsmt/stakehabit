import { expect, test, vi } from 'vitest';
import { patient } from './patient-rpc';

const busy = { data: { error: { code: -32004, message: 'preflight queue full' } } };

function serverWith(post: ReturnType<typeof vi.fn>) {
  return patient({ httpClient: { post } } as never, [0, 0]) as {
    httpClient: { post: (url: string) => Promise<unknown> };
  };
}

test('repeats a request that a busy node refused', async () => {
  const answer = { data: { result: 1 } };
  const post = vi.fn().mockResolvedValueOnce(busy).mockResolvedValue(answer);
  await expect(serverWith(post).httpClient.post('/')).resolves.toBe(answer);
  expect(post).toHaveBeenCalledTimes(2);
});

test('passes on other errors, and gives up in the end', async () => {
  const other = { data: { error: { code: -32602 } } };
  const failing = vi.fn().mockResolvedValue(other);
  await expect(serverWith(failing).httpClient.post('/')).resolves.toBe(other);
  expect(failing).toHaveBeenCalledTimes(1);

  const full = vi.fn().mockResolvedValue(busy);
  await expect(serverWith(full).httpClient.post('/')).resolves.toBe(busy);
  expect(full).toHaveBeenCalledTimes(3);
});
