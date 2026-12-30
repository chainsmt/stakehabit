import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { api, type Challenge } from './api';
import { getBalances, type Balances } from './balances';
import { useAction } from './use-action';

interface Store<T> {
  get: (key: string) => T | undefined;
  refresh: (key: string) => Promise<void>;
  subscribe: (listener: () => void) => () => void;
}

/** Keeps the last answers, so a screen that was open before appears at once. */
export function createStore<T>(load: (key: string) => Promise<T>): Store<T> {
  const values = new Map<string, { value: T; turn: number }>();
  const listeners = new Set<() => void>();
  let turns = 0;
  return {
    get: (key) => values.get(key)?.value,
    async refresh(key) {
      const turn = ++turns;
      const value = await load(key);
      // A slow answer must not replace a newer one.
      if (turn < (values.get(key)?.turn ?? 0)) return;
      values.set(key, { value, turn });
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

/** Loads a value now and again regularly, while the page is visible. */
function useStore<T>(store: Store<T>, key: string, refreshMs: number) {
  const value = useSyncExternalStore(
    store.subscribe,
    () => store.get(key),
    () => undefined,
  );
  const { error, run } = useAction();
  const refresh = useCallback(() => store.refresh(key), [store, key]);
  const retry = useCallback(() => void run('load', refresh), [run, refresh]);
  useEffect(() => {
    retry();
    const update = () => {
      if (document.hidden) return;
      refresh().catch((cause) => console.error('Refresh failed', cause));
    };
    const timer = setInterval(update, refreshMs);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [retry, refresh, refreshMs]);
  return { value, error, refresh, retry };
}

// Keys start with the wallet's address, so people who share a device never
// see each other's data.
const balanceStore = createStore<Balances>(getBalances);
const challengesStore = createStore<Challenge[]>(() => api.challenges());
const challengeStore = createStore<Challenge>((key) =>
  api.challenge(key.split('/')[1]!),
);

export const useBalances = (address: string) =>
  useStore(balanceStore, address, 20_000);

export const useChallenges = (address: string) =>
  useStore(challengesStore, address, 10_000);

export function useChallenge(address: string, id: string) {
  const key = `${address}/${id}`;
  // Its days last a minute, so ten seconds would be a long wait.
  const practice = challengeStore.get(key)?.practice;
  const { value, ...rest } = useStore(challengeStore, key, practice ? 4_000 : 10_000);
  const listed = challengesStore.get(address)?.find((c) => c.id === id);
  return { value: value ?? listed, ...rest };
}

export function useNow(everyMs = 1_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(timer);
  }, [everyMs]);
  return now;
}
