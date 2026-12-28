'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { PasskeyForm } from '@/components/passkey-form';
import { Logo } from '@/components/site';
import { useWallet } from '@/components/wallet-provider';

export default function StartPage() {
  const { user } = useWallet();
  const router = useRouter();

  useEffect(() => {
    if (user) router.replace('/challenges');
  }, [user, router]);

  return (
    <main className="mx-auto max-w-md px-5 py-6">
      <Logo href="/" />
      <h1 className="mt-10 text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">
        Open your wallet
      </h1>
      <p className="mt-3 mb-8 text-lg text-muted">
        Your fingerprint, face, or screen lock is the key. Then challenge a
        friend, or play a four-minute practice round alone.{' '}
        <Link
          href="/how-it-works"
          className="font-semibold text-ink underline underline-offset-4"
        >
          How it works
        </Link>
      </p>
      <PasskeyForm />
    </main>
  );
}
