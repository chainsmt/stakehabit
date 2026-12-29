import type { rpc } from '@stellar/stellar-sdk';

/** What a Stellar RPC server answers when too many requests are waiting. */
const BUSY = -32004;

/**
 * Makes a server repeat what a busy node refused. The node has not looked at
 * such a request, so this is safe for transactions too.
 */
export function patient<T extends Pick<rpc.Server, 'httpClient'>>(
  server: T,
  delaysMs = [500, 1_500, 3_000, 5_000],
): T {
  const { httpClient } = server;
  const post = httpClient.post.bind(httpClient);
  httpClient.post = async (...request: Parameters<typeof post>) => {
    for (const delay of delaysMs) {
      const response = await post(...request);
      const { error } = (response.data ?? {}) as { error?: { code?: unknown } };
      if (error?.code !== BUSY) return response;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
    return post(...request);
  };
  return server;
}
