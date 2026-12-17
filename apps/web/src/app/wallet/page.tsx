'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/button';
import { useWallet } from '@/components/wallet-provider';
import { formatAmount } from '@/lib/amount';
import { getBalances, type Balances } from '@/lib/balances';
import { TOKENS } from '@/lib/config';
import { getKit, requireSuccess } from '@/lib/kit';
import { useAction } from '@/lib/use-action';

export default function WalletPage() {
  const { address, signOut } = useWallet();
  const { pending, error, run } = useAction();
  const [balances, setBalances] = useState<Balances>();
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  const refresh = useCallback(async () => {
    if (address) setBalances(await getBalances(address));
  }, [address]);

  useEffect(() => {
    if (address === null) router.replace('/');
    else void run('refresh', refresh);
  }, [address, refresh, router, run]);

  if (!address) return null;

  return (
    <main className="mx-auto max-w-xl px-5 py-8">
      <header className="flex items-center justify-between">
        <p className="text-xl font-bold">StakeHabit</p>
        <button
          className="min-h-11 px-2 font-semibold underline underline-offset-4"
          onClick={() => void run('signOut', signOut)}
        >
          Sign out
        </button>
      </header>

      <h1 className="mt-8 font-score text-6xl font-extrabold">Wallet</h1>
      <dl className="mt-4 divide-y-2 divide-line border-y-2 border-line">
        {(['XLM', 'USDC'] as const).map((token) => (
          <div key={token} className="flex items-baseline justify-between py-3">
            <dt className="text-lg font-semibold">{token}</dt>
            <dd
              data-testid={`balance-${token}`}
              className="font-score text-5xl font-bold tabular-nums"
            >
              {balances ? formatAmount(balances[token]) : '…'}
            </dd>
          </div>
        ))}
      </dl>

      <Button
        className="mt-6 w-full"
        disabled={pending !== null}
        onClick={() =>
          void run('fund', async () => {
            requireSuccess(await getKit().fundWallet(TOKENS.XLM.contract));
            await refresh();
          })
        }
      >
        {pending === 'fund' ? 'Adding test XLM' : 'Add test XLM'}
      </Button>
      {error && (
        <p role="alert" className="mt-4 font-semibold text-alert">
          {error}
        </p>
      )}

      <h2 className="mt-10 text-xl font-bold">Your address</h2>
      <p data-testid="address" className="mt-1 break-all text-muted">
        {address}
      </p>
      <Button
        variant="secondary"
        className="mt-3"
        onClick={() =>
          void run('copy', async () => {
            await navigator.clipboard.writeText(address);
            setCopied(true);
          })
        }
      >
        {copied ? 'Address copied' : 'Copy address'}
      </Button>
    </main>
  );
}
