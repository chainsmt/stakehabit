'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { Button, buttonClass } from '@/components/button';
import { ErrorMessage, Field } from '@/components/field';
import { Reminders } from '@/components/reminders';
import { SignedIn } from '@/components/signed-in';
import { Avatar, Loading, LoadFailed, PageTitle, Panel } from '@/components/ui';
import { useWallet } from '@/components/wallet-provider';
import { api, type Challenge, type User } from '@/lib/api';
import { getRivals, type Rival } from '@/lib/duel';
import { t } from '@/lib/language';
import { getStats } from '@/lib/stats';
import { useChallenges } from '@/lib/store';
import { summarize } from '@/lib/summary';
import { useAction } from '@/lib/use-action';

export default function ProfilePage() {
  return (
    <SignedIn title={t('Profile', 'Profil')}>
      {(user) => <Profile user={user} />}
    </SignedIn>
  );
}

function Profile({ user }: { user: User }) {
  const { value: challenges, error, retry } = useChallenges(user.address);

  return (
    <>
      <PageTitle>{user.name}</PageTitle>
      {challenges ? (
        <Statistics challenges={challenges} />
      ) : (
        <div className="mt-6">
          {error ? <LoadFailed error={error} onRetry={retry} /> : <Loading blocks={['h-24']} />}
        </div>
      )}
      <div className="mt-10 grid items-start gap-x-10 gap-y-10 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-10">
          <Rivals rivals={getRivals(challenges ?? [])} />
          <Rename user={user} />
          <CloseAccount />
        </div>
        <div className="space-y-6 max-lg:order-first">
          <Reminders />
          <Backup />
        </div>
      </div>
    </>
  );
}

function Statistics({ challenges }: { challenges: Challenge[] }) {
  const stats = getStats(challenges);
  const rows: [string, ReactNode][] = [
    [t('Challenges won', 'Kazanılan düellolar'), stats.won],
    [t('Challenges tied', 'Berabere biten düellolar'), stats.tied],
    [t('Challenges lost', 'Kaybedilen düellolar'), stats.lost],
    [
      t('Successful days', 'Başarılı günler'),
      t(
        `${stats.successfulDays} of ${stats.recordedDays}`,
        `${stats.successfulDays} / ${stats.recordedDays}`,
      ),
    ],
    [t('Best streak', 'En iyi seri'), formatDays(stats.bestStreak)],
    [t('Won so far', 'Bugüne kadar kazanılan'), summarize(challenges, 0).won],
  ];
  return (
    <section aria-label={t('Statistics', 'İstatistikler')} className="mt-5">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 rounded-2xl bg-surface p-5 sm:grid-cols-3 sm:p-6 lg:grid-cols-6">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-2xl font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {stats.practiceRounds > 0 && (
        <p className="mt-3 text-sm text-muted">
          {t(
            `Your ${stats.practiceRounds === 1 ? 'practice round is' : `${stats.practiceRounds} practice rounds are`} not in these numbers. Only duels with a friend count.`,
            `${stats.practiceRounds === 1 ? 'Deneme turun' : `${stats.practiceRounds} deneme turun`} bu sayılara dahil değil. Yalnızca bir arkadaşınla yaptığın düellolar sayılır.`,
          )}
        </p>
      )}
    </section>
  );
}

function Rivals({ rivals }: { rivals: Rival[] }) {
  return (
    <section aria-label={t('Rivals', 'Rakipler')} className="min-w-0">
      <h2 className="text-xl font-bold">{t('Rivals', 'Rakipler')}</h2>
      {rivals.length === 0 ? (
        <>
          <p className="mt-1 text-muted">
            {t('Your record against each friend shows up here after your first finished challenge.', 'Her arkadaşına karşı durumun, biten ilk düellodan sonra burada görünür.')}
          </p>
          <Link href="/challenges/new" className={`mt-4 ${buttonClass()}`}>
            {t('Challenge a friend', 'Bir arkadaşına meydan oku')}
          </Link>
        </>
      ) : (
        <ul className="mt-3 divide-y divide-line">
          {rivals.map((rival) => (
            <RivalItem key={rival.address} {...rival} />
          ))}
        </ul>
      )}
    </section>
  );
}

function RivalItem({ name, won, lost, tied, last }: Rival) {
  const ties = tied > 0 && t(tied === 1 ? ', 1 tie' : `, ${tied} ties`, `, ${tied} beraberlik`);
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
      <Avatar name={name} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{name}</p>
        <p className="text-muted">
          {won > lost
            ? t('You lead', 'Sen öndesin')
            : won < lost
              ? t(`${name} leads`, `${name} önde`)
              : t('You are level', 'Durum eşit')}
          {ties}
        </p>
      </div>
      <p className="text-3xl font-bold tabular-nums">
        <span className="sr-only">{t('Challenges won by you and them', 'Senin ve onun kazandığı düellolar')}: </span>
        <span className="text-you">{won}</span>
        <span className="px-1.5 text-muted">:</span>
        {lost}
      </p>
      <Link
        href={`/challenges/new?from=${last.id}`}
        aria-label={t(`Rematch with ${name}`, `${name} ile rövanş`)}
        className={buttonClass('secondary')}
      >
        {t('Rematch', 'Rövanş')}
      </Link>
    </li>
  );
}

/** Losing the only Passkey means losing the wallet, so it asks early. */
function Backup() {
  const [passkeys, setPasskeys] = useState<number>();
  const { run } = useAction();
  useEffect(
    () => void run('load', async () => setPasskeys((await api.passkeys()).length)),
    [run],
  );
  if (passkeys !== 1) return null;
  return (
    <Panel title={t('Add a backup Passkey', 'Yedek Passkey ekle')}>
      <p className="mt-1 mb-4">
        {t('Only one Passkey opens your wallet. If you lose it, nobody can restore it.', 'Cüzdanını yalnızca bir Passkey açıyor. Onu kaybedersen kimse geri getiremez.')}
      </p>
      <Link href="/wallet/passkeys" className={buttonClass('secondary')}>
        {t('Add a backup', 'Yedek ekle')}
      </Link>
    </Panel>
  );
}

function formatDays(days: number): string {
  return t(days === 1 ? '1 day' : `${days} days`, `${days} gün`);
}

function Rename({ user }: { user: User }) {
  const { rename } = useWallet();
  const [name, setName] = useState(user.name);
  const { pending, error, run } = useAction();
  return (
    <form
      className="rounded-2xl bg-surface p-5 sm:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        void run('rename', () => rename(name.trim()));
      }}
    >
      <Field
        label={t('Your name', 'Adın')}
        required
        pattern=".*\S.*"
        maxLength={40}
        autoComplete="nickname"
        hint={t('Your friends see it in shared challenges.', 'Arkadaşların ortak düellolarda görür.')}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Button
        type="submit"
        variant="secondary"
        className="mt-3"
        disabled={pending !== null || name.trim() === user.name}
      >
        {pending ? t('Saving', 'Kaydediliyor') : t('Save name', 'Adı kaydet')}
      </Button>
      <ErrorMessage>{error}</ErrorMessage>
    </form>
  );
}

function CloseAccount() {
  const { closeAccount } = useWallet();
  const [confirming, setConfirming] = useState(false);
  const { pending, error, run } = useAction();
  return (
    <Panel title={t('Close account', 'Hesabı kapat')}>
      <p className="mt-1">
        {t('This permanently erases your name, check-in numbers, and notes. Finished challenges stay visible to your friends without your name. Your wallet and its balance stay on Stellar, controlled by your Passkey.', "Bu işlem adını, girdiğin sayıları ve notları kalıcı olarak siler. Biten düellolar arkadaşlarına adın olmadan görünmeye devam eder. Cüzdanın ve bakiyesi Stellar'da, Passkey anahtarının kontrolünde kalır.")}
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        {confirming ? (
          <>
            <Button
              disabled={pending !== null}
              onClick={() => void run('close', closeAccount)}
            >
              {pending ? t('Closing', 'Kapatılıyor') : t('Erase my data', 'Verilerimi sil')}
            </Button>
            <Button
              variant="secondary"
              disabled={pending !== null}
              onClick={() => setConfirming(false)}
            >
              {t('Keep account', 'Hesap kalsın')}
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={() => setConfirming(true)}>
            {t('Close account', 'Hesabı kapat')}
          </Button>
        )}
      </div>
      <ErrorMessage>{error}</ErrorMessage>
    </Panel>
  );
}
