'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  getPushState,
  turnOffPush,
  turnOnPush,
  type PushState,
} from '@/lib/push';
import { useAction } from '@/lib/use-action';
import { Button } from './button';
import { ErrorMessage } from './field';

const HINTS: Record<PushState, string> = {
  on: 'This device tells you when a friend joins, when a day is about to end without your target, and who won.',
  off: 'Get a message when a friend joins, when a day is about to end without your target, and who won.',
  blocked:
    'Notifications are blocked. Allow them for this site in your browser settings.',
  'needs-install':
    'On an iPhone, open the Share menu, choose "Add to Home Screen", and turn on reminders in the installed app.',
  unavailable: 'This browser cannot show notifications.',
};

/** With `offerOnly`, it disappears unless there is something to turn on. */
export function Reminders({ offerOnly = false }: { offerOnly?: boolean }) {
  const [state, setState] = useState<PushState>();
  const { pending, error, run } = useAction();
  const refresh = useCallback(async () => setState(await getPushState()), []);
  useEffect(() => void run('load', refresh), [refresh, run]);

  if (!state || (offerOnly && state !== 'off' && state !== 'needs-install')) {
    return null;
  }
  const change = (action: () => Promise<void>) =>
    void run('change', async () => {
      await action();
      await refresh();
    });
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">Reminders</h2>
      <p className="mt-1">{HINTS[state]}</p>
      {(state === 'on' || state === 'off') && (
        <Button
          variant="secondary"
          className="mt-3"
          disabled={pending !== null}
          onClick={() => change(state === 'on' ? turnOffPush : turnOnPush)}
        >
          {state === 'on' ? 'Turn off reminders' : 'Turn on reminders'}
        </Button>
      )}
      <ErrorMessage>{error}</ErrorMessage>
    </section>
  );
}
