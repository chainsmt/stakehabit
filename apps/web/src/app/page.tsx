'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { DuelBoard } from '@/components/duel-board';
import { PasskeyForm } from '@/components/passkey-form';
import { useWallet } from '@/components/wallet-provider';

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
  const { user } = useWallet();
  const router = useRouter();

  useEffect(() => {
    if (user) router.replace('/challenges');
  }, [user, router]);

  return (
    <main className="mx-auto grid min-h-dvh max-w-6xl content-center gap-10 px-5 py-8 lg:grid-cols-2 lg:gap-20">
      <section>
        <p className="text-xl font-bold">StakeHabit</p>
        <h1 className="mt-6 max-w-lg font-score text-6xl leading-[0.92] font-extrabold text-balance sm:text-7xl">
          Keep the habit or pay your friend
        </h1>
        <p className="mt-4 mb-8 max-w-md text-lg text-muted">
          You both stake the same amount and check in every day. Whoever has
          more successful days takes the pool. A tie returns both stakes.
        </p>
        <PasskeyForm />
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
