'use client';

import Image, { type StaticImageData } from 'next/image';
import Link from 'next/link';
import { use, useState } from 'react';
import { Button, buttonClass } from '@/components/button';
import { CheckinForm } from '@/components/checkin-form';
import { Details } from '@/components/details';
import { DuelBoard, type BoardDay } from '@/components/duel-board';
import { ErrorMessage } from '@/components/field';
import { InvitePanel } from '@/components/invite-panel';
import { CallOpponent } from '@/components/practice-round';
import { hasPlayed, PracticeGuide } from '@/components/practice-guide';
import { PracticeQuestion } from '@/components/practice-question';
import { PublicRecordList } from '@/components/public-record';
import { Reminders } from '@/components/reminders';
import { SignedIn } from '@/components/signed-in';
import { Loading, LoadFailed, PageTitle, Panel, Thumb } from '@/components/ui';
import lose from '@/images/payout-lose.webp';
import tie from '@/images/payout-tie.webp';
import win from '@/images/payout-win.webp';
import type { Challenge, Side } from '@/lib/api';
import { cancelChallenge, closeDay, finalizeChallenge } from '@/lib/contract';
import {
  describeGoal,
  describeStatus,
  formatDuration,
  formatStake,
  formatTime,
  getOpenDay,
} from '@/lib/describe';
import { describeLead, describeOutcome, getOutcome, getSides } from '@/lib/duel';
import { describeCategory, getPicture } from '@/lib/habits';
import { t } from '@/lib/language';
import { useChallenge, useNow } from '@/lib/store';
import { useAction } from '@/lib/use-action';

const PAYOUTS: Record<string, StaticImageData> = { win, lose, tie };

export default function ChallengePage({ params }: PageProps<'/challenges/[id]'>) {
  const { id } = use(params);
  return (
    <SignedIn title={t('Challenge', 'Düello')}>
      {(user) => <ChallengeView id={id} address={user.address} />}
    </SignedIn>
  );
}

function ChallengeView({ id, address }: { id: string; address: string }) {
  const { value: challenge, error: loadError, refresh, retry } = useChallenge(address, id);
  const now = useNow();
  const { pending, error, run } = useAction();
  const [answered, setAnswered] = useState(false);
  if (!challenge) {
    return loadError ? <LoadFailed error={loadError} onRetry={retry} /> : <Loading />;
  }

  const { status, creator, opponent, endAt } = challenge;
  const expired = Date.parse(challenge.joinDeadline ?? '') <= now;
  const finished = status === 'active' && Date.parse(endAt ?? '') <= now;
  const day = getOpenDay(challenge, now);
  const { you, friend } = getSides(challenge);

  return (
    <>
      <header className="flex items-center gap-4 sm:gap-6">
        <Thumb picture={getPicture(challenge.category)} className="size-20 sm:size-28" />
        <div className="min-w-0">
          <PageTitle>{challenge.title}</PageTitle>
          <p className="mt-1 sm:text-lg">{describeGoal(challenge)}</p>
          <p data-testid="status" className="text-muted sm:text-lg">
            {describeStatus(challenge, now)}
          </p>
        </div>
      </header>

      <div className="mt-8 grid items-start gap-x-10 gap-y-6 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-6">
          {getOutcome(challenge) && <Ending challenge={challenge} answered={answered} />}
          {challenge.practice && (
            <PracticeGuide challenge={challenge} now={now} answered={answered} />
          )}
          {challenge.practice && (status === 'settled' || hasPlayed(challenge)) && (
            <div id="question" className="scroll-mt-20">
              <PracticeQuestion challengeId={id} onAnswered={() => setAnswered(true)} />
            </div>
          )}
          {status === 'open' &&
            !expired &&
            (challenge.practice ? (
              <CallOpponent challengeId={id} onJoined={refresh} />
            ) : (
              <InvitePanel challenge={challenge} />
            ))}
          {/* In a practice round, the question takes its place. */}
          {day && !(challenge.practice && hasPlayed(challenge)) && (
            <CheckinForm
              key={day.index}
              challenge={challenge}
              address={address}
              day={day}
              saved={you?.days[day.index]}
              onSaved={refresh}
            />
          )}
          {finished && !challenge.practice && (
            <Panel title={t('The last day is over', 'Son gün bitti')}>
              <p className="mt-1 mb-4">
                {t('The payout happens on its own, usually within a few hours. You can also start it now.', 'Ödeme kendiliğinden yapılır, genellikle birkaç saat içinde. İstersen şimdi de başlatabilirsin.')}
              </p>
              <Button
                variant="secondary"
                disabled={pending !== null}
                onClick={() =>
                  void run('settle', async () => {
                    for (const [index, { success }] of creator.days.entries()) {
                      if (success === null) await closeDay(challenge, index);
                    }
                    await finalizeChallenge(challenge);
                    await refresh();
                  })
                }
              >
                {pending === 'settle'
                  ? t('Settling', 'Sonuçlandırılıyor')
                  : t('Settle it myself', 'Kendim sonuçlandırayım')}
              </Button>
              <ErrorMessage>{error}</ErrorMessage>
            </Panel>
          )}

          {(status === 'active' || status === 'settled') && (
            <section
              aria-label={t('Score', 'Skor')}
              className="rounded-2xl border border-line p-5 sm:p-6"
            >
              {status === 'active' && (
                <p className="mb-5 text-xl font-bold">{describeLead(challenge)}</p>
              )}
              <DuelBoard
                left={{
                  name: t('You', 'Sen'),
                  fullName: you?.name,
                  days: toDays(you, challenge),
                }}
                right={{
                  name: friend?.name ?? '',
                  days: toDays(friend, challenge),
                }}
                pool={formatStake(challenge, 2n)}
                today={day?.index ?? null}
              />
              <p className="mt-5 text-muted">
                {challenge.referee
                  ? t('All numbers are self-reported. Each of you signs your own days, and a contract on Stellar counts them. We cannot change the score.', "Sayıların hepsi kişinin kendi beyanıdır. Herkes kendi gününü imzalar, Stellar'daki bir sözleşme sayar. Skoru biz de değiştiremeyiz.")
                  : t("All numbers are self-reported, not verified. StakeHabit's server records each day's result on Stellar after the day ends.", "Sayıların hepsi kişinin kendi beyanıdır, doğrulanmaz. StakeHabit sunucusu her günün sonucunu gün bittikten sonra Stellar'a kaydeder.")}
              </p>
            </section>
          )}
          <Notes sides={[creator, ...(opponent ? [opponent] : [])]} />
        </div>

        <aside className="min-w-0 space-y-6">
          <Panel title={t('Terms', 'Şartlar')}>
            {challenge.description && (
              <p className="mt-2 break-words">{challenge.description}</p>
            )}
            <Details rows={describeTerms(challenge, now)} />
            {status === 'open' && (
              <>
                <Button
                  variant="secondary"
                  className="mt-4 w-full"
                  disabled={pending !== null}
                  onClick={() =>
                    void run('cancel', async () => {
                      await cancelChallenge(challenge);
                      await refresh();
                    })
                  }
                >
                  {pending === 'cancel'
                    ? t('Cancelling', 'İptal ediliyor')
                    : t('Cancel and refund my stake', 'İptal et ve paramı geri al')}
                </Button>
                <ErrorMessage>{error}</ErrorMessage>
              </>
            )}
          </Panel>
          <PublicRecordList challenge={challenge} />
          {(status === 'open' || status === 'active') && !challenge.practice && (
            <Reminders offerOnly />
          )}
        </aside>
      </div>
    </>
  );
}

/** Who got the stakes, and what to do next. */
function Ending({ challenge, answered }: { challenge: Challenge; answered: boolean }) {
  const picture = PAYOUTS[getOutcome(challenge) ?? ''];
  const next = challenge.practice ? '/challenges/new' : `/challenges/new?from=${challenge.id}`;
  return (
    <section
      aria-label={t('Result', 'Sonuç')}
      className="overflow-hidden rounded-2xl bg-surface sm:flex sm:items-center"
    >
      {picture && (
        <Image
          src={picture}
          alt=""
          priority
          sizes="(min-width: 40rem) 22rem, 100vw"
          className="aspect-[14/9] w-full object-cover sm:w-1/2"
        />
      )}
      <div className="p-5 sm:p-6">
        <p className="text-2xl font-bold text-balance">{describeOutcome(challenge)}</p>
        {challenge.practice && challenge.status === 'settled' && !answered && (
          <a href="#question" className={`mt-4 mr-3 ${buttonClass()}`}>
            {t('Answer one question', 'Tek soruyu yanıtla')}
          </a>
        )}
        <Link
          href={next}
          className={`mt-4 ${buttonClass(challenge.practice ? 'secondary' : 'primary')}`}
        >
          {challenge.practice
            ? t('Challenge a friend', 'Bir arkadaşına meydan oku')
            : challenge.status === 'settled'
              ? t('Play again', 'Tekrar oyna')
              : t('Create it again', 'Yeniden oluştur')}
        </Link>
      </div>
    </section>
  );
}

function describeTerms(challenge: Challenge, now: number): [string, string][] {
  const { status, category, joinDeadline, startAt, endAt } = challenge;
  const rows: [string, string][] = [
    [t('Category', 'Kategori'), describeCategory(category)],
    [t('Stake each', 'Kişi başı yatırılan'), formatStake(challenge)],
  ];
  if (startAt && endAt) {
    rows.push(
      [t('Starts', 'Başlangıç'), formatTime(startAt)],
      [t('Ends', 'Bitiş'), formatTime(endAt)],
    );
  }
  const deadlines: [string, string | null][] =
    status === 'open'
      ? [[t('Time left to join', 'Katılmak için kalan'), joinDeadline]]
      : status === 'active'
        ? [
            [t('Time until the start', 'Başlamasına kalan'), startAt],
            [t('Time left', 'Kalan süre'), endAt],
          ]
        : [];
  const next = deadlines.find(([, at]) => at && Date.parse(at) > now);
  if (next?.[1]) {
    rows.push([next[0], formatDuration(Date.parse(next[1]) - now)]);
  }
  return rows;
}

function toDays(side: Side | null, challenge: Challenge): BoardDay[] {
  return (
    side?.days ??
    Array<BoardDay>(challenge.durationDays).fill({ value: null, success: null })
  );
}

function Notes({ sides }: { sides: Side[] }) {
  const notes = sides
    .flatMap((side) =>
      side.days.map(({ note }, day) => ({
        note,
        day,
        name: side.isYou ? t('You', 'Sen') : side.name,
      })),
    )
    .filter(({ note }) => note)
    .sort((a, b) => b.day - a.day);
  if (notes.length === 0) return null;
  return (
    <section>
      <h2 className="text-lg font-bold">{t('Notes', 'Notlar')}</h2>
      <ul className="mt-2 space-y-3">
        {notes.map(({ note, day, name }) => (
          <li key={`${day}-${name}`} className="break-words">
            <span className="block text-muted">
              {t(`${name}, day ${day + 1}`, `${name}, ${day + 1}. gün`)}
            </span>
            {note}
          </li>
        ))}
      </ul>
    </section>
  );
}
