'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Button, buttonClass } from '@/components/button';
import { Details } from '@/components/details';
import { ErrorMessage } from '@/components/field';
import { SignedIn } from '@/components/signed-in';
import { useWallet } from '@/components/wallet-provider';
import { formatAmount } from '@/lib/amount';
import {
  api,
  type Challenge,
  type HeldPayout,
  type Movement,
} from '@/lib/api';
import { getBalances, type Balances } from '@/lib/balances';
import { TOKENS } from '@/lib/config';
import { claimPayout } from '@/lib/contract';
import { formatTime } from '@/lib/describe';
import { getKit, requireSuccess } from '@/lib/kit';
import { summarize } from '@/lib/summary';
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
      <h1 className="text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">Wallet</h1>
      <dl className="mt-4 divide-y divide-line border-y border-line">
        {(['XLM', 'USDC'] as const).map((token) => (
          <div key={token} className="flex items-baseline justify-between py-3">
            <dt className="text-lg font-semibold">{token}</dt>
            <dd
              data-testid={`balance-${token}`}
              className="text-3xl font-bold tracking-tight tabular-nums"
            >
              {balances ? formatAmount(balances[token]) : '…'}
            </dd>
          </div>
        ))}
      </dl>
      <Stakes />
      <HeldPayouts address={address} onClaimed={refresh} />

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
      <Link
        href="/wallet/send"
        className={`mt-3 w-full ${buttonClass('secondary')}`}
      >
        Send
      </Link>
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

      <h2 className="mt-10 text-xl font-bold">Passkeys</h2>
      <p className="mt-1">
        Without a Passkey, nobody can open this wallet, not even StakeHabit.
        Keep a backup on another device.
      </p>
      <Link
        href="/wallet/passkeys"
        className={`mt-3 ${buttonClass('secondary')}`}
      >
        Manage Passkeys
      </Link>

      <History />
    </>
  );
}

function Stakes() {
  const [challenges, setChallenges] = useState<Challenge[]>();
  const { error, run } = useAction();
  useEffect(
    () => void run('load', async () => setChallenges(await api.challenges())),
    [run],
  );
  if (!challenges) return <ErrorMessage>{error}</ErrorMessage>;
  const { staked, won } = summarize(challenges, 0);
  return (
    <Details
      rows={[
        ['Locked in challenges', staked],
        ['Won so far', won],
      ]}
    />
  );
}

/** Appears only when a payout failed, for example to a frozen wallet. */
function HeldPayouts({
  address,
  onClaimed,
}: {
  address: string;
  onClaimed: () => Promise<void>;
}) {
  const [payouts, setPayouts] = useState<HeldPayout[]>([]);
  const { pending, error, run } = useAction();
  const load = useCallback(
    async () => setPayouts(await api.heldPayouts()),
    [],
  );
  useEffect(() => void run('load', load), [load, run]);

  return (
    <>
      {payouts.map((payout) => {
        const amount = `${formatAmount(BigInt(payout.amount))} ${payout.token}`;
        return (
          <section key={payout.token} className="mt-6 rounded-2xl bg-surface p-5">
            <h2 className="text-xl font-bold">{amount} is waiting for you</h2>
            <p className="mt-1">
              The payout could not be delivered to your wallet, so the contract
              keeps it for you.
            </p>
            <Button
              className="mt-4 w-full"
              disabled={pending !== null}
              onClick={() =>
                void run('claim', async () => {
                  await claimPayout(address, payout);
                  await Promise.all([load(), onClaimed()]);
                })
              }
            >
              {pending === 'claim' ? 'Claiming' : `Claim ${amount}`}
            </Button>
          </section>
        );
      })}
      <ErrorMessage>{error}</ErrorMessage>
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
      <ul className="mt-2 divide-y divide-line">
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
              <span className="text-xl font-semibold whitespace-nowrap tabular-nums">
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
