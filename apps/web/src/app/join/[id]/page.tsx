'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { use, useEffect, useState } from 'react';
import { Button, buttonClass } from '@/components/button';
import { ErrorMessage } from '@/components/field';
import { PasskeyForm } from '@/components/passkey-form';
import { Logo } from '@/components/site';
import { useWallet } from '@/components/wallet-provider';
import { api, type Invite } from '@/lib/api';
import { joinChallenge } from '@/lib/contract';
import { describeGoal, formatStake, formatTime } from '@/lib/describe';
import { parseInviteSecret } from '@/lib/invite';
import { useAction } from '@/lib/use-action';

export default function JoinPage({ params }: PageProps<'/join/[id]'>) {
  const { id } = use(params);
  const { user } = useWallet();
  const router = useRouter();
  const [invite, setInvite] = useState<Invite>();
  const { pending, error, run } = useAction();

  useEffect(
    () => void run('load', async () => setInvite(await api.invite(id))),
    [id, run],
  );

  async function join(terms: Invite, address: string) {
    const secret = parseInviteSecret(window.location.hash);
    if (!secret) {
      throw new Error('This link is incomplete. Ask your friend for the full link.');
    }
    await joinChallenge(address, terms, secret);
    router.push(`/challenges/${id}`);
  }

  return (
    <main className="mx-auto max-w-xl px-5 py-8">
      <Logo href="/" />
      {invite && (
        <>
          <h1 className="mt-6 text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl break-words">
            {invite.creator.name} challenged you
          </h1>
          <p className="mt-4 text-2xl font-bold break-words">{invite.title}</p>
          <p className="text-lg">{describeGoal(invite)}</p>
          {invite.description && <p className="mt-2">{invite.description}</p>}
          <p className="mt-4 text-lg">
            You each stake{' '}
            <strong className="rounded-lg bg-you-soft text-ink px-3 py-0.5 whitespace-nowrap">
              {formatStake(invite)}
            </strong>
          </p>
          {invite.status === 'open' ? (
            <>
              <p className="mt-6 mb-6 rounded-2xl bg-surface p-4">
                Check-ins are self-reported and neither of you can reject them.
                StakeHabit&apos;s server records each day&apos;s result on Stellar.
                Your stake is locked until the challenge ends, and you cannot
                leave early. Join before {formatTime(invite.joinDeadline!)}.
              </p>
              {user ? (
                <>
                  <Button
                    className="w-full"
                    disabled={pending !== null}
                    onClick={() => void run('join', () => join(invite, user.address))}
                  >
                    {pending === 'join' ? 'Joining' : `Join and stake ${formatStake(invite)}`}
                  </Button>
                  <Link href="/wallet" className={`mt-3 w-full ${buttonClass('secondary')}`}>
                    Open wallet
                  </Link>
                </>
              ) : (
                <PasskeyForm />
              )}
            </>
          ) : (
            <p className="mt-6 text-lg font-semibold">
              This invitation is no longer open.
            </p>
          )}
        </>
      )}
      <ErrorMessage>{error}</ErrorMessage>
    </main>
  );
}
