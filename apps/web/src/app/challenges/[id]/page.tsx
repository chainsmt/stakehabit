'use client';

import Link from 'next/link';
import { use, useCallback, useEffect, useState } from 'react';
import { Button, buttonClass } from '@/components/button';
import { CheckinForm } from '@/components/checkin-form';
import { Details } from '@/components/details';
import { DuelBoard, type BoardDay } from '@/components/duel-board';
import { ErrorMessage } from '@/components/field';
import { CallOpponent } from '@/components/practice-round';
import { PublicRecordList } from '@/components/public-record';
import { Reminders } from '@/components/reminders';
import { SignedIn } from '@/components/signed-in';
import { api, type Challenge, type Side } from '@/lib/api';
import { cancelChallenge, finalizeChallenge } from '@/lib/contract';
import {
  describeGoal,
  describeStatus,
  formatDuration,
  formatStake,
  formatTime,
  getOpenDay,
} from '@/lib/describe';
import { getInviteLink } from '@/lib/invite';
import { useAction } from '@/lib/use-action';
import { t } from '@/lib/language';

const REFRESH_MS = 10_000;

export default function ChallengePage({ params }: PageProps<'/challenges/[id]'>) {
  const { id } = use(params);
  return <SignedIn>{() => <ChallengeView id={id} />}</SignedIn>;
}

function ChallengeView({ id }: { id: string }) {
  const [challenge, setChallenge] = useState<Challenge>();
  const [now, setNow] = useState(() => Date.now());
  const { pending, error, run } = useAction();

  const refresh = useCallback(
    async () => setChallenge(await api.challenge(id)),
    [id],
  );
  useEffect(() => {
    void run('load', refresh);
    const timer = setInterval(() => {
      refresh().catch((cause) => console.error('Refresh failed', cause));
    }, REFRESH_MS);
    const clock = setInterval(() => setNow(Date.now()), 1_000);
    return () => {
      clearInterval(timer);
      clearInterval(clock);
    };
  }, [refresh, run]);

  if (!challenge) return <ErrorMessage>{error}</ErrorMessage>;

  const { status, creator, opponent, endAt } = challenge;
  const expired = Date.parse(challenge.joinDeadline ?? '') <= now;
  const finished = status === 'active' && Date.parse(endAt ?? '') <= now;
  const day = getOpenDay(challenge, now);
  const [you, friend] = creator.isYou ? [creator, opponent] : [opponent, creator];

  return (
    <>
      <h1 className="text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl break-words">
        {challenge.title}
      </h1>
      <p className="mt-3 text-lg">{describeGoal(challenge)}</p>
      <p data-testid="status" className="text-lg text-muted">
        {describeStatus(challenge, now)}
      </p>
      {challenge.description && <p className="mt-3">{challenge.description}</p>}

      {status === 'open' && (
        <section className="mt-6">
          {!expired &&
            (challenge.practice ? (
              <CallOpponent challengeId={id} onJoined={refresh} />
            ) : (
              <InviteLink challengeId={id} title={challenge.title} />
            ))}
          <Button
            variant="secondary"
            className="mt-3 w-full"
            disabled={pending !== null}
            onClick={() =>
              void run('cancel', async () => {
                await cancelChallenge(challenge);
                await refresh();
              })
            }
          >
            {pending === 'cancel' ? t('Cancelling', 'İptal ediliyor') : t('Cancel and refund my stake', 'İptal et ve paramı geri al')}
          </Button>
        </section>
      )}
      {day && (
        <CheckinForm
          key={day.index}
          challenge={challenge}
          day={day}
          saved={you?.days[day.index]}
          onSaved={refresh}
        />
      )}
      {status === 'settled' && (
        <p className="mt-6 text-2xl font-bold">{describeOutcome(challenge, you, friend)}</p>
      )}
      {(status === 'settled' || status === 'cancelled') && (
        <Link
          href={
            challenge.practice
              ? '/challenges/new'
              : `/challenges/new?from=${id}`
          }
          className={`mt-5 w-full ${buttonClass()}`}
        >
          {challenge.practice
            ? t('Challenge a friend', 'Bir arkadaşına meydan oku')
            : status === 'settled'
              ? t('Play again', 'Tekrar oyna')
              : t('Create it again', 'Yeniden oluştur')}
        </Link>
      )}
      {finished && (
        <Button
          variant="secondary"
          className="mt-6 w-full"
          disabled={pending !== null}
          onClick={() =>
            void run('settle', async () => {
              await finalizeChallenge(challenge);
              await refresh();
            })
          }
        >
          {pending === 'settle' ? t('Settling', 'Sonuçlandırılıyor') : t('Settle it myself', 'Kendim sonuçlandırayım')}
        </Button>
      )}
      <ErrorMessage>{error}</ErrorMessage>

      {status !== 'cancelled' && (
        <section className="mt-10" aria-label={t('Score', 'Skor')}>
          <DuelBoard
            left={{ name: t('You', 'Sen'), days: toDays(you, challenge) }}
            right={{ name: friend?.name ?? t('Your friend', 'Arkadaşın'), days: toDays(friend, challenge) }}
            pool={formatStake(challenge, opponent ? 2n : 1n)}
          />
          <p className="mt-4 text-muted">
            {t("All numbers are self-reported, not verified. StakeHabit's server records each day's result on Stellar after the day ends.", "Sayıların hepsi kişinin kendi beyanıdır, doğrulanmaz. StakeHabit sunucusu her günün sonucunu gün bittikten sonra Stellar'a kaydeder.")}
          </p>
        </section>
      )}
      <section className="mt-10">
        <h2 className="text-xl font-bold">{t('Terms', 'Şartlar')}</h2>
        <Details rows={describeTerms(challenge, now)} />
      </section>
      <PublicRecordList challenge={challenge} />
      {(status === 'open' || status === 'active') && !challenge.practice && (
        <Reminders offerOnly />
      )}
      <Notes sides={[creator, ...(opponent ? [opponent] : [])]} />
    </>
  );
}

function describeCategory(category: string): string {
  const turkish: Record<string, string> = {
    fitness: 'Spor',
    reading: 'Okuma',
    study: 'Ders',
    health: 'Sağlık',
    other: 'Diğer',
  };
  const english = category.charAt(0).toUpperCase() + category.slice(1);
  return t(english, turkish[category] ?? english);
}

function describeTerms(
  challenge: Challenge,
  now: number,
): [string, string][] {
  const { status, category, joinDeadline, startAt, endAt } = challenge;
  const rows: [string, string][] = [
    [t('Category', 'Kategori'), describeCategory(category)],
    [t('Stake each', 'Kişi başı yatırılan'), formatStake(challenge)],
  ];
  if (startAt && endAt) {
    rows.push([t('Starts', 'Başlangıç'), formatTime(startAt)], [t('Ends', 'Bitiş'), formatTime(endAt)]);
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

/** The friend's days are empty until someone joins. */
function toDays(side: Side | null, challenge: Challenge): BoardDay[] {
  return (
    side?.days ??
    Array<BoardDay>(challenge.durationDays).fill({ value: null, success: null })
  );
}

function Notes({ sides }: { sides: Side[] }) {
  const notes = sides
    .flatMap((side) =>
      side.days.map(({ note }, day) => ({ note, day, name: side.isYou ? t('You', 'Sen') : side.name })),
    )
    .filter(({ note }) => note)
    .sort((a, b) => b.day - a.day);
  if (notes.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">{t('Notes', 'Notlar')}</h2>
      <ul className="mt-2 space-y-2">
        {notes.map(({ note, day, name }) => (
          <li key={`${day}-${name}`} className="break-words">
            <span className="font-semibold">
              {t(`${name}, day ${day + 1}`, `${name}, ${day + 1}. gün`)}:
            </span>{' '}
            {note}
          </li>
        ))}
      </ul>
    </section>
  );
}

function describeOutcome(challenge: Challenge, you: Side | null, friend: Side | null) {
  const difference = (you?.successfulDays ?? 0) - (friend?.successfulDays ?? 0);
  const stake = formatStake(challenge);
  const pool = formatStake(challenge, 2n);
  if (difference === 0) {
    return t(
      `It is a tie. You got your ${stake} back.`,
      `Berabere. ${stake} geri aldın.`,
    );
  }
  return difference > 0
    ? t(`You won ${pool}.`, `${pool} kazandın.`)
    : t(`${friend?.name} won ${pool}.`, `${friend?.name} ${pool} kazandı.`);
}

function InviteLink({ challengeId, title }: { challengeId: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const { error, run } = useAction();
  const link = getInviteLink(challengeId);
  if (!link) {
    return (
      <p>
        {t('The invitation link is only on the device where you created this challenge.', 'Davet linki yalnızca bu düelloyu oluşturduğun cihazda bulunur.')}
      </p>
    );
  }
  async function share() {
    try {
      await navigator.share({
        text: t(`I challenge you: ${title}. Are you in?`, `Sana meydan okuyorum: ${title}. Var mısın?`),
        url: link!,
      });
    } catch (error) {
      // Closing the share menu is not a failure.
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        throw error;
      }
    }
  }
  return (
    <>
      <p className="font-semibold">{t('Send this link to one friend:', 'Bu linki bir arkadaşına gönder:')}</p>
      <p data-testid="invite-link" className="mt-1 rounded-xl bg-surface p-4 break-all">
        {link}
      </p>
      {'share' in navigator && (
        <Button className="mt-3 w-full" onClick={() => void run('share', share)}>
          {t('Send invitation', 'Daveti gönder')}
        </Button>
      )}
      <Button
        variant={'share' in navigator ? 'secondary' : 'primary'}
        className="mt-3 w-full"
        onClick={() =>
          void run('copy', async () => {
            await navigator.clipboard.writeText(link);
            setCopied(true);
          })
        }
      >
        {copied ? t('Link copied', 'Link kopyalandı') : t('Copy invitation link', 'Davet linkini kopyala')}
      </Button>
      <ErrorMessage>{error}</ErrorMessage>
    </>
  );
}
