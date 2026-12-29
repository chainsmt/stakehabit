/** What a Stellar RPC server answers when too many requests are waiting. */
const BUSY = -32004;

/** Repeats a read that a busy server refused. */
export async function retryBusy<T>(
  read: () => Promise<T>,
  delaysMs = [500, 1_500],
): Promise<T> {
  for (const delay of delaysMs) {
    try {
      return await read();
    } catch (error) {
      if ((error as { code?: unknown } | null)?.code !== BUSY) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  return read();
}
