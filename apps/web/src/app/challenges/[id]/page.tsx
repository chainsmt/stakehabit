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
            {pending === 'cancel' ? 'Cancelling' : 'Cancel and refund my stake'}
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
            ? 'Challenge a friend'
            : status === 'settled'
              ? 'Play again'
              : 'Create it again'}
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
          {pending === 'settle' ? 'Settling' : 'Settle it myself'}
        </Button>
      )}
      <ErrorMessage>{error}</ErrorMessage>

      {status !== 'cancelled' && (
        <section className="mt-10" aria-label="Score">
          <DuelBoard
            left={{ name: 'You', days: toDays(you, challenge) }}
            right={{ name: friend?.name ?? 'Your friend', days: toDays(friend, challenge) }}
            pool={formatStake(challenge, opponent ? 2n : 1n)}
          />
          <p className="mt-4 text-muted">
            All numbers are self-reported, not verified. StakeHabit&apos;s
            server records each day&apos;s result on Stellar after the day
            ends.
          </p>
        </section>
      )}
      <section className="mt-10">
        <h2 className="text-xl font-bold">Terms</h2>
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

function describeTerms(
  challenge: Challenge,
  now: number,
): [string, string][] {
  const { status, category, joinDeadline, startAt, endAt } = challenge;
  const rows: [string, string][] = [
    ['Category', category.charAt(0).toUpperCase() + category.slice(1)],
    ['Stake each', formatStake(challenge)],
  ];
  if (startAt && endAt) {
    rows.push(['Starts', formatTime(startAt)], ['Ends', formatTime(endAt)]);
  }
  const deadlines: [string, string | null][] =
    status === 'open'
      ? [['Time left to join', joinDeadline]]
      : status === 'active'
        ? [
            ['Time until the start', startAt],
            ['Time left', endAt],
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
      side.days.map(({ note }, day) => ({ note, day, name: side.isYou ? 'You' : side.name })),
    )
    .filter(({ note }) => note)
    .sort((a, b) => b.day - a.day);
  if (notes.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">Notes</h2>
      <ul className="mt-2 space-y-2">
        {notes.map(({ note, day, name }) => (
          <li key={`${day}-${name}`} className="break-words">
            <span className="font-semibold">
              {name}, day {day + 1}:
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
  if (difference === 0) return `It is a tie. You got your ${formatStake(challenge)} back.`;
  return difference > 0
    ? `You won ${formatStake(challenge, 2n)}.`
    : `${friend?.name} won ${formatStake(challenge, 2n)}.`;
}

function InviteLink({ challengeId, title }: { challengeId: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const { error, run } = useAction();
  const link = getInviteLink(challengeId);
  if (!link) {
    return (
      <p>
        The invitation link is only on the device where you created this
        challenge.
      </p>
    );
  }
  async function share() {
    try {
      await navigator.share({
        text: `I challenge you: ${title}. Are you in?`,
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
      <p className="font-semibold">Send this link to one friend:</p>
      <p data-testid="invite-link" className="mt-1 rounded-xl bg-surface p-4 break-all">
        {link}
      </p>
      {'share' in navigator && (
        <Button className="mt-3 w-full" onClick={() => void run('share', share)}>
          Send invitation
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
        {copied ? 'Link copied' : 'Copy invitation link'}
      </Button>
      <ErrorMessage>{error}</ErrorMessage>
    </>
  );
}
