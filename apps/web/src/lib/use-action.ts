import { useCallback, useState } from 'react';
import { describeError } from './errors';

/** Runs one async action at a time and keeps its error for display. */
export function useAction() {
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async (name: string, action: () => Promise<void>) => {
    setPending(name);
    setError(null);
    try {
      await action();
    } catch (cause) {
      console.error(`${name} failed`, cause);
      setError(describeError(cause));
    } finally {
      setPending(null);
    }
  }, []);

  return { pending, error, run };
}
