import type { Logger } from '@nestjs/common';

/** Runs a task again and again, never overlapping. Returns a stop function. */
export function repeat(
  task: () => Promise<void>,
  intervalMs: number,
  logger: Logger,
): () => void {
  let timer: NodeJS.Timeout | undefined;
  let stopped = false;
  const loop = async () => {
    try {
      await task();
    } catch (error) {
      logger.error(`Run failed: ${String(error)}`);
    }
    if (!stopped) timer = setTimeout(() => void loop(), intervalMs);
  };
  void loop();
  return () => {
    stopped = true;
    clearTimeout(timer);
  };
}
