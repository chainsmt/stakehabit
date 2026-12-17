'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/button';
import { ErrorMessage } from '@/components/field';
import { SignedIn } from '@/components/signed-in';
import { useWallet } from '@/components/wallet-provider';
import { formatAmount } from '@/lib/amount';
import { getBalances, type Balances } from '@/lib/balances';
import { TOKENS } from '@/lib/config';
import { getKit, requireSuccess } from '@/lib/kit';
import { useAction } from '@/lib/use-action';

export default function WalletPage() {
  return <SignedIn>{(user) => <WalletView address={user.address} />}</SignedIn>;
}

function WalletView({ address }: { address: string }) {
  const { signOut } = useWallet();
  const { pending, error, run } = useAction();
  const [balances, setBalances] = useState<Balances>();
  const [copied, setCopied] = useState(false);

  const refresh = useCallback(
    async () => setBalances(await getBalances(address)),
    [address],
  );
  useEffect(() => void run('refresh', refresh), [refresh, run]);

  return (
    <>
      <h1 className="font-score text-6xl font-extrabold">Wallet</h1>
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
      <ErrorMessage>{error}</ErrorMessage>

      <h2 className="mt-10 text-xl font-bold">Your address</h2>
      <p data-testid="address" className="mt-1 break-all text-muted">
        {address}
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button
          variant="secondary"
          onClick={() =>
            void run('copy', async () => {
              await navigator.clipboard.writeText(address);
              setCopied(true);
            })
          }
        >
          {copied ? 'Address copied' : 'Copy address'}
        </Button>
        <Button variant="secondary" onClick={() => void run('signOut', signOut)}>
          Sign out
        </Button>
      </div>
    </>
  );
}
