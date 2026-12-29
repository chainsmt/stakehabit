'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { Details } from '@/components/details';
import { DuelRow, TodayCard } from '@/components/duel-card';
import { PracticeRound } from '@/components/practice-round';
import { SignedIn } from '@/components/signed-in';
import { Loading, LoadFailed, PageTitle, Panel } from '@/components/ui';
import type { Challenge } from '@/lib/api';
import { getOpenDay } from '@/lib/describe';
import { getHabits, getPicture } from '@/lib/habits';
import { t } from '@/lib/language';
import { useChallenges, useNow } from '@/lib/store';
import { summarize } from '@/lib/summary';

/** Finished challenges that show before someone asks for all of them. */
const SHOWN = 5;

export default function ChallengesPage() {
  return (
    <SignedIn title={t('Challenges', 'Düellolar')}>
      {(user) => <Home address={user.address} />}
    </SignedIn>
  );
}

function Home({ address }: { address: string }) {
  const { value: challenges, error, refresh, retry } = useChallenges(address);
  const now = useNow();
  if (!challenges) {
    return error ? <LoadFailed error={error} onRetry={retry} /> : <Loading />;
  }

  const practice = !challenges.some(knowsTheGame) && <PracticeRound address={address} />;
  if (challenges.length === 0) return <Welcome practice={practice} />;

  const summary = summarize(challenges, now);
  const running = challenges.filter(({ status }) => status === 'open' || status === 'active');
  const waiting = running.filter((challenge) => !getOpenDay(challenge, now));
  const finished = challenges.filter((challenge) => !running.includes(challenge));
  return (
    <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-10">
        <section>
          <PageTitle>
            {summary.today.length > 0 ? t('Today', 'Bugün') : t('Challenges', 'Düellolar')}
          </PageTitle>
          {summary.today.length > 0 ? (
            <ul className="mt-5 space-y-4">
              {summary.today.map(({ challenge }) => (
                <TodayCard key={challenge.id} challenge={challenge} now={now} onSaved={refresh} />
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-muted">
              {t('There is no number to enter right now.', 'Şu an girilecek bir sonuç yok.')}
            </p>
          )}
        </section>
        {waiting.length > 0 && (
          <DuelList title={t('Coming up', 'Sırada')} challenges={waiting} now={now} />
        )}
        {finished.length > 0 && (
          <DuelList title={t('Finished', 'Bitenler')} challenges={finished} now={now} />
        )}
      </div>

      <aside className="space-y-4">
        <Panel title={t('Your stakes', 'Yatırdıkların')}>
          <Details
            rows={[
              [t('Active challenges', 'Süren düellolar'), summary.active],
              [t('Staked now', 'Şu an yatırılan'), summary.staked],
              [t('Won so far', 'Bugüne kadar kazanılan'), summary.won],
            ]}
          />
        </Panel>
        {practice}
      </aside>
    </div>
  );
}

function DuelList({
  title,
  challenges,
  now,
}: {
  title: string;
  challenges: Challenge[];
  now: number;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? challenges : challenges.slice(0, SHOWN);
  return (
    <section>
      <h2 className="text-xl font-bold">{title}</h2>
      <ul className="mt-2">
        {shown.map((challenge) => (
          <DuelRow key={challenge.id} challenge={challenge} now={now} />
        ))}
      </ul>
      {shown.length < challenges.length && (
        <button
          type="button"
          className="mt-2 min-h-11 font-semibold underline underline-offset-4"
          onClick={() => setAll(true)}
        >
          {t(`Show all ${challenges.length}`, `${challenges.length} düellonun tamamını göster`)}
        </button>
      )}
    </section>
  );
}

/** The first visit: pick a habit, or try it alone. */
function Welcome({ practice }: { practice: ReactNode }) {
  return (
    <div className="flex flex-col">
      <PageTitle>{t('What do you want to do every day?', 'Her gün ne yapmak istiyorsun?')}</PageTitle>
      <p className="mt-2 max-w-prose text-lg text-muted">
        {t('Pick a daily goal, stake on it, and send the link to a friend.', 'Günlük bir hedef seç, üzerine yatır ve linki bir arkadaşına gönder.')}
      </p>
      <ul className="mt-6 grid grid-cols-2 max-sm:order-2 gap-3 sm:gap-4 lg:grid-cols-5">
        {getHabits().map(({ category, label }) => (
          <li key={category} className="last:max-lg:col-span-2">
            <Link href={`/challenges/new?habit=${category}`} className="group block">
              <Image
                src={getPicture(category)}
                alt=""
                sizes="(min-width: 64rem) 14rem, 50vw"
                className={`w-full rounded-2xl object-cover ${category === 'other' ? 'max-lg:aspect-[2/1] lg:aspect-square' : 'aspect-square'}`}
              />
              <span className="mt-2 block font-semibold group-hover:underline group-hover:underline-offset-4">
                {label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {/* On phones the pictures would push it off the screen. */}
      <div className="mt-8 max-w-2xl max-sm:order-1 max-sm:mt-6">{practice}</div>
    </div>
  );
}

/** Nobody needs practice during a practice round, or after a real challenge. */
function knowsTheGame({ practice, status }: Challenge): boolean {
  return practice ? status === 'open' || status === 'active' : status === 'settled';
}
