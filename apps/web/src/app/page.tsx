'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/button';
import { DuelBoard } from '@/components/duel-board';
import { useWallet } from '@/components/wallet-provider';
import { useAction } from '@/lib/use-action';

const example = {
  left: {
    name: 'You',
    days: [true, true, false, true, true, true, null, null],
  },
  right: {
    name: 'Deniz',
    days: [false, true, true, false, true, true, null, null],
  },
};

export default function WelcomePage() {
  const { address, create, signIn } = useWallet();
  const { pending, error, run } = useAction();
  const [name, setName] = useState('');
  const router = useRouter();

  useEffect(() => {
    if (address) router.replace('/wallet');
  }, [address, router]);

  const busy = pending !== null || address !== null;

  return (
    <main className="mx-auto grid min-h-dvh max-w-6xl content-center gap-10 px-5 py-8 lg:grid-cols-2 lg:gap-20">
      <section>
        <p className="text-xl font-bold">StakeHabit</p>
        <h1 className="mt-6 max-w-lg font-score text-6xl leading-[0.92] font-extrabold text-balance sm:text-7xl">
          Keep the habit or pay your friend
        </h1>
        <p className="mt-4 max-w-md text-lg text-muted">
          You both stake the same amount and check in every day. Whoever has
          more successful days takes the pool. A tie returns both stakes.
        </p>

        <form
          className="mt-8 max-w-md"
          onSubmit={(event) => {
            event.preventDefault();
            void run('create', () => create(name.trim()));
          }}
        >
          <label htmlFor="name" className="font-semibold">
            Your name
          </label>
          <input
            id="name"
            required
            pattern=".*\S.*"
            maxLength={40}
            autoComplete="nickname"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1.5 block min-h-12 w-full rounded-xl border-2 border-ink bg-white px-4 text-lg"
          />
          <Button type="submit" disabled={busy} className="mt-4 w-full">
            {pending === 'create'
              ? 'Creating your wallet'
              : 'Create wallet with a Passkey'}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            className="mt-3 w-full"
            onClick={() => void run('signIn', signIn)}
          >
            {pending === 'signIn' ? 'Signing in' : 'Sign in with a Passkey'}
          </Button>
          {error && (
            <p role="alert" className="mt-4 font-semibold text-alert">
              {error}
            </p>
          )}
          <p className="mt-4 text-muted">
            StakeHabit runs on Stellar Testnet, so stakes have no real value.
            If you lose your Passkey, you lose access to this wallet.
          </p>
        </form>
      </section>

      <section aria-label="Example challenge" className="self-center">
        <h2 className="mb-4 text-xl font-bold">
          Example: 10,000 steps a day, 8 days
        </h2>
        <DuelBoard {...example} pool="20 XLM" />
      </section>
    </main>
  );
}
