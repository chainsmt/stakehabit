'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { buttonClass } from '@/components/button';
import { Details } from '@/components/details';
import { ErrorMessage } from '@/components/field';
import { PracticeRound } from '@/components/practice-round';
import { SignedIn } from '@/components/signed-in';
import { api, type Challenge } from '@/lib/api';
import { describeStatus, formatNumber, formatStake, formatTime } from '@/lib/describe';
import { summarize, type Today } from '@/lib/summary';
import { useAction } from '@/lib/use-action';
import { t } from '@/lib/language';

const REFRESH_MS = 10_000;

export default function ChallengesPage() {
  return (
    <SignedIn>{(user) => <ChallengeList address={user.address} />}</SignedIn>
  );
}

function ChallengeList({ address }: { address: string }) {
  const [challenges, setChallenges] = useState<Challenge[]>();
  const [now, setNow] = useState(() => Date.now());
  const { error, run } = useAction();
  const refresh = useCallback(async () => {
    setChallenges(await api.challenges());
    setNow(Date.now());
  }, []);
  useEffect(() => {
    void run('load', refresh);
    const timer = setInterval(() => {
      refresh().catch((cause) => console.error('Refresh failed', cause));
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh, run]);
  const summary = summarize(challenges ?? [], now);

  return (
    <>
      {summary.today.length > 0 && (
        <section aria-label={t('Today', 'Bugün')} className="mb-10">
          <h1 className="text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">{t('Today', 'Bugün')}</h1>
          <ul className="mt-4 space-y-3">
            {summary.today.map((item) => (
              <TodayItem key={item.challenge.id} {...item} />
            ))}
          </ul>
        </section>
      )}

      <h2 className="text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">{t('Challenges', 'Düellolar')}</h2>
      {challenges?.length === 0 ? (
        <p className="mt-3 text-lg text-muted">
          {t('Pick a daily goal, stake on it, and send the link to a friend.', 'Günlük bir hedef seç, üzerine yatır ve linki bir arkadaşına gönder.')}
        </p>
      ) : (
        challenges && (
          <Details
            rows={[
              [t('Active challenges', 'Süren düellolar'), summary.active],
              [t('Staked now', 'Şu an yatırılan'), summary.staked],
              [t('Won so far', 'Bugüne kadar kazanılan'), summary.won],
            ]}
          />
        )
      )}
      <Link href="/challenges/new" className={`mt-5 w-full ${buttonClass()}`}>
        {t('Create challenge', 'Düello oluştur')}
      </Link>
      <ErrorMessage>{error}</ErrorMessage>
      {challenges && !challenges.some(isRunningPractice) && (
        <PracticeRound address={address} />
      )}
      <ul className="mt-8 divide-y divide-line border-line not-empty:border-y">
        {challenges?.map((challenge) => (
          <li key={challenge.id}>
            <Link
              href={`/challenges/${challenge.id}`}
              className="flex items-center justify-between gap-4 py-4 hover:bg-surface"
            >
              <span className="min-w-0">
                <span className="block truncate text-lg font-semibold">
                  {challenge.title}
                </span>
                <span className="block text-muted">
                  {describeStatus(challenge, now)}
                </span>
              </span>
              <span className="rounded-lg bg-you-soft text-ink px-3 py-1 font-bold whitespace-nowrap">
                {formatStake(challenge, challenge.opponent ? 2n : 1n)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function isRunningPractice({ practice, status }: Challenge): boolean {
  return practice && (status === 'open' || status === 'active');
}

function TodayItem({ challenge, value, closesAt }: Today) {
  const { dailyTarget, targetUnit } = challenge;
  const done = value ?? 0;
  const met = done >= dailyTarget;
  const closes = formatTime(new Date(closesAt).toISOString());
  return (
    <li>
      <Link
        href={`/challenges/${challenge.id}`}
        className="block rounded-2xl bg-surface p-4"
      >
        <span className="flex items-baseline justify-between gap-4">
          <span className="truncate text-lg font-semibold">
            {challenge.title}
          </span>
          <span className="font-semibold whitespace-nowrap underline underline-offset-4">
            {value === null ? t('Check in', 'Sonucu gir') : t('Update', 'Güncelle')}
          </span>
        </span>
        <progress
          max={dailyTarget}
          value={Math.min(done, dailyTarget)}
          aria-label={t(`${challenge.title} progress`, `${challenge.title} ilerlemesi`)}
          className="mt-2 block h-3 w-full appearance-none overflow-hidden rounded-full [&::-moz-progress-bar]:bg-you [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:bg-you"
        />
        <span className="mt-2 block text-muted">
          {formatNumber(done)} {t('of', '/')} {formatNumber(dailyTarget)}{' '}
          {targetUnit}
          {met ? t(', target met', ', hedef tuttu') : t(`, until ${closes}`, `, son: ${closes}`)}
        </span>
      </Link>
    </li>
  );
}
