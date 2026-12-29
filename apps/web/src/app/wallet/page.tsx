'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Button, buttonClass } from '@/components/button';
import { Details } from '@/components/details';
import { ErrorMessage } from '@/components/field';
import { ReceiveIcon, SendIcon } from '@/components/icons';
import { SignedIn } from '@/components/signed-in';
import { AddTestXlm } from '@/components/top-up';
import { PageTitle, Panel } from '@/components/ui';
import { useWallet } from '@/components/wallet-provider';
import { formatAmount } from '@/lib/amount';
import { api, type HeldPayout, type Movement } from '@/lib/api';
import { claimPayout } from '@/lib/contract';
import { formatTime } from '@/lib/describe';
import { t } from '@/lib/language';
import { useBalances, useChallenges } from '@/lib/store';
import { summarize } from '@/lib/summary';
import { useAction } from '@/lib/use-action';

export default function WalletPage() {
  return (
    <SignedIn title={t('Wallet', 'Cüzdan')}>
      {(user) => <WalletView address={user.address} />}
    </SignedIn>
  );
}

function WalletView({ address }: { address: string }) {
  const { signOut } = useWallet();
  const { pending, error, run } = useAction();
  const { value: balances, error: loadError, refresh } = useBalances(address);
  const [copied, setCopied] = useState(false);

  return (
    <>
      <PageTitle>{t('Wallet', 'Cüzdan')}</PageTitle>
      <div className="mt-6 grid items-start gap-x-10 gap-y-8 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-8">
          <Panel label={t('Balance', 'Bakiye')}>
            <dl className="flex flex-wrap gap-x-12 gap-y-4">
              {(['XLM', 'USDC'] as const).map((token) => (
                <div key={token}>
                  <dt className="font-medium text-muted">{token}</dt>
                  <dd
                    data-testid={`balance-${token}`}
                    className="text-4xl font-bold tracking-tight tabular-nums sm:text-5xl"
                  >
                    {balances ? formatAmount(balances[token]) : '…'}
                  </dd>
                </div>
              ))}
            </dl>
            <ErrorMessage>{balances ? null : loadError}</ErrorMessage>
            <div className="mt-6 flex flex-wrap items-start gap-3">
              <AddTestXlm onAdded={refresh} />
              <Link href="/wallet/send" className={buttonClass('secondary')}>
                {t('Send', 'Gönder')}
              </Link>
            </div>
          </Panel>
          <HeldPayouts address={address} onClaimed={refresh} />
          <History />
        </div>

        <aside className="min-w-0 space-y-6">
          <Stakes address={address} />
          <Panel title={t('Your address', 'Adresin')}>
            <p data-testid="address" className="mt-1 text-sm break-all text-muted">
              {address}
            </p>
            <Button
              variant="secondary"
              className="mt-4"
              onClick={() =>
                void run('copy', async () => {
                  await navigator.clipboard.writeText(address);
                  setCopied(true);
                })
              }
            >
              {copied ? t('Address copied', 'Adres kopyalandı') : t('Copy address', 'Adresi kopyala')}
            </Button>
          </Panel>
          <Panel title={t('Passkeys', 'Passkey anahtarları')}>
            <p className="mt-1 mb-4">
              {t('Without a Passkey, nobody can open this wallet, not even StakeHabit. Keep a backup on another device.', 'Passkey olmadan bu cüzdanı kimse açamaz, StakeHabit bile. Başka bir cihazda yedek bulundur.')}
            </p>
            <Link href="/wallet/passkeys" className={buttonClass('secondary')}>
              {t('Manage Passkeys', 'Passkey anahtarlarını yönet')}
            </Link>
          </Panel>
          <Button
            variant="secondary"
            className="w-full"
            disabled={pending !== null}
            onClick={() => void run('signOut', signOut)}
          >
            {t('Sign out', 'Çıkış yap')}
          </Button>
          <ErrorMessage>{error}</ErrorMessage>
        </aside>
      </div>
    </>
  );
}

function Stakes({ address }: { address: string }) {
  const { value: challenges, error } = useChallenges(address);
  if (!challenges) return <ErrorMessage>{error}</ErrorMessage>;
  const { staked, won } = summarize(challenges, 0);
  return (
    <Panel title={t('In challenges', 'Düellolarda')}>
      <Details
        rows={[
          [t('Locked now', 'Şu an kilitli'), staked],
          [t('Won so far', 'Bugüne kadar kazanılan'), won],
        ]}
      />
    </Panel>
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
          <section key={payout.token} className="rounded-2xl bg-you-soft p-5">
            <h2 className="text-xl font-bold">{t(`${amount} is waiting for you`, `${amount} seni bekliyor`)}</h2>
            <p className="mt-1">
              {t('The payout could not be delivered to your wallet, so the contract keeps it for you.', 'Ödeme cüzdanına ulaştırılamadı, bu yüzden sözleşme senin için saklıyor.')}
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
              {pending === 'claim' ? t('Claiming', 'Alınıyor') : t(`Claim ${amount}`, `${amount} al`)}
            </Button>
          </section>
        );
      })}
      <ErrorMessage>{error}</ErrorMessage>
    </>
  );
}

function describeMovement({ kind, challenge: { title } }: Movement): string {
  switch (kind) {
    case 'stake':
      return t(`Staked on ${title}`, `Yatırıldı: ${title}`);
    case 'refund':
      return t(`Stake returned from ${title}`, `Geri alındı: ${title}`);
    case 'win':
      return t(`Won ${title}`, `Kazanıldı: ${title}`);
  }
}

function History() {
  const [movements, setMovements] = useState<Movement[]>();
  const { error, run } = useAction();
  useEffect(
    () => void run('load', async () => setMovements(await api.transactions())),
    [run],
  );

  return (
    <section aria-label={t('Stakes and payouts', 'Yatırılanlar ve ödemeler')}>
      <h2 className="text-xl font-bold">{t('Stakes and payouts', 'Yatırılanlar ve ödemeler')}</h2>
      {movements?.length === 0 && (
        <p className="mt-1 text-muted">
          {t('Nothing yet. Stakes show up here about 10 seconds after you confirm them.', 'Henüz bir şey yok. Yatırdıkların, onayından yaklaşık 10 saniye sonra burada görünür.')}
        </p>
      )}
      <ul className="mt-2 divide-y divide-line">
        {movements?.map((movement) => {
          const { id, amount, token, txHash, occurredAt } = movement;
          return (
            <li key={id} className="flex items-center gap-4 py-3">
              <span
                className={`grid size-10 shrink-0 place-items-center rounded-full ${amount.startsWith('-') ? 'bg-surface text-ink' : 'bg-you-soft text-you'}`}
              >
                {amount.startsWith('-') ? (
                  <SendIcon className="size-5" />
                ) : (
                  <ReceiveIcon className="size-5" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">
                  {describeMovement(movement)}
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
              <span className="text-lg font-semibold whitespace-nowrap tabular-nums">
                {formatChange(BigInt(amount))} {token}
              </span>
            </li>
          );
        })}
      </ul>
      <ErrorMessage>{error}</ErrorMessage>
    </section>
  );
}

function formatChange(units: bigint): string {
  return units < 0n ? `−${formatAmount(-units)}` : `+${formatAmount(units)}`;
}
