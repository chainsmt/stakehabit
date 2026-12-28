'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { getBalances } from '@/lib/balances';
import { TOKENS } from '@/lib/config';
import { createChallenge } from '@/lib/contract';
import {
  createInviteSecret,
  getInviteSecret,
  saveInviteSecret,
} from '@/lib/invite';
import { getKit, requireSuccess } from '@/lib/kit';
import { useAction } from '@/lib/use-action';
import { Button } from './button';
import { ErrorMessage } from './field';

/** Offers a whole challenge in about four minutes, without a friend. */
export function PracticeRound({ address }: { address: string }) {
  const router = useRouter();
  const [available, setAvailable] = useState(false);
  const { pending, error, run } = useAction();
  useEffect(
    () =>
      void run('load', async () =>
        setAvailable((await api.practice()).available),
      ),
    [run],
  );

  async function start() {
    const invite = await createInviteSecret();
    const { draft, input } = await api.startPractice(invite.hash);
    saveInviteSecret(draft.id, invite.secret);
    if ((await getBalances(address)).XLM < BigInt(input.stakeAmount)) {
      requireSuccess(await getKit().fundWallet(TOKENS.XLM.contract));
    }
    await createChallenge(address, input, draft);
    router.push(`/challenges/${draft.id}`);
  }

  if (!available) return null;
  return (
    <section className="mt-6 rounded-2xl bg-surface p-5">
      <h2 className="text-xl font-bold">Try it alone first</h2>
      <p className="mt-1">
        Play two one-minute days against a practice opponent. You stake 5 test
        XLM, check in twice, and see the payout in about four minutes.
      </p>
      <Button
        variant="secondary"
        className="mt-4 w-full"
        disabled={pending !== null}
        onClick={() => void run('start', start)}
      >
        {pending === 'start' ? 'Staking 5 XLM' : 'Play a practice round'}
      </Button>
      <ErrorMessage>{error}</ErrorMessage>
    </section>
  );
}

/** Brings the opponent in as soon as the person's stake is on Stellar. */
export function CallOpponent({
  challengeId,
  onJoined,
}: {
  challengeId: string;
  onJoined: () => Promise<void>;
}) {
  const { pending, error, run } = useAction();
  const call = useCallback(
    () =>
      run('call', async () => {
        const secret = getInviteSecret(challengeId);
        if (!secret) {
          throw new Error('Open this round on the device where you started it.');
        }
        await api.callOpponent(challengeId, secret);
        await onJoined();
      }),
    [challengeId, onJoined, run],
  );
  useEffect(() => void call(), [call]);

  if (!error) return null;
  return (
    <>
      <ErrorMessage>{error}</ErrorMessage>
      <Button
        className="mt-3 w-full"
        disabled={pending !== null}
        onClick={() => void call()}
      >
        Call the opponent again
      </Button>
    </>
  );
}
