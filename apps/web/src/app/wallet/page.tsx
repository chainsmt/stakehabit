'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/button';
import { ErrorMessage } from '@/components/field';
import { SignedIn } from '@/components/signed-in';
import { useWallet } from '@/components/wallet-provider';
import { formatAmount } from '@/lib/amount';
import { api, type Movement } from '@/lib/api';
import { getBalances, type Balances } from '@/lib/balances';
import { TOKENS } from '@/lib/config';
import { formatTime } from '@/lib/describe';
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

      <History />
    </>
  );
}

const movementLabels = {
  stake: 'Staked on',
  refund: 'Stake returned from',
  win: 'Won',
};

function History() {
  const [movements, setMovements] = useState<Movement[]>();
  const { error, run } = useAction();
  useEffect(
    () => void run('load', async () => setMovements(await api.transactions())),
    [run],
  );

  return (
    <section className="mt-10" aria-label="Stakes and payouts">
      <h2 className="text-xl font-bold">Stakes and payouts</h2>
      {movements?.length === 0 && (
        <p className="mt-1 text-muted">
          Nothing yet. Stakes show up here about 10 seconds after you confirm
          them.
        </p>
      )}
      <ul className="mt-2 divide-y-2 divide-line">
        {movements?.map(
          ({ id, kind, amount, token, challenge, txHash, occurredAt }) => (
            <li key={id} className="flex items-center justify-between gap-4 py-3">
              <span className="min-w-0">
                <span className="block truncate font-semibold">
                  {movementLabels[kind]} {challenge.title}
                </span>
                <a
                  href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-muted underline underline-offset-4"
                >
                  {formatTime(occurredAt)}
                </a>
              </span>
              <span className="font-score text-3xl font-bold whitespace-nowrap tabular-nums">
                {formatChange(BigInt(amount))} {token}
              </span>
            </li>
          ),
        )}
      </ul>
      <ErrorMessage>{error}</ErrorMessage>
    </section>
  );
}

function formatChange(units: bigint): string {
  return units < 0n ? `−${formatAmount(-units)}` : `+${formatAmount(units)}`;
}
