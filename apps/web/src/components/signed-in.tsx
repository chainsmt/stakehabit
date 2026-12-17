'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import type { User } from '@/lib/api';
import { useWallet } from './wallet-provider';

/** Page frame for signed-in screens. Everyone else goes to the welcome page. */
export function SignedIn({
  children,
}: {
  children: (user: User) => ReactNode;
}) {
  const { user } = useWallet();
  const router = useRouter();

  useEffect(() => {
    if (user === null) router.replace('/');
  }, [user, router]);

  if (!user) return null;
  return (
    <div className="mx-auto max-w-xl px-5 py-6">
      <header className="mb-8 flex items-center justify-between">
        <Link href="/challenges" className="text-xl font-bold">
          StakeHabit
        </Link>
        <Link
          href="/wallet"
          className="flex min-h-11 items-center px-2 font-semibold underline underline-offset-4"
        >
          Wallet
        </Link>
      </header>
      <main>{children(user)}</main>
    </div>
  );
}
