'use client';

import { use, useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/button';
import { DuelBoard, type DayResult } from '@/components/duel-board';
import { ErrorMessage } from '@/components/field';
import { SignedIn } from '@/components/signed-in';
import { api, type Challenge, type Side } from '@/lib/api';
import { cancelChallenge, finalizeChallenge } from '@/lib/contract';
import { describeGoal, describeStatus, formatStake } from '@/lib/describe';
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

  const refresh = useCallback(async () => {
    setChallenge(await api.challenge(id));
    setNow(Date.now());
  }, [id]);
  useEffect(() => {
    void run('load', refresh);
    const timer = setInterval(() => {
      refresh().catch((cause) => console.error('Refresh failed', cause));
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [refresh, run]);

  if (!challenge) return <ErrorMessage>{error}</ErrorMessage>;

  const { status, creator, opponent, endAt } = challenge;
  const expired = Date.parse(challenge.joinDeadline ?? '') <= now;
  const finished = status === 'active' && Date.parse(endAt ?? '') <= now;
  const [you, friend] = creator.isYou ? [creator, opponent] : [opponent, creator];

  return (
    <>
      <h1 className="font-score text-6xl leading-none font-extrabold break-words">
        {challenge.title}
      </h1>
      <p className="mt-3 text-lg">{describeGoal(challenge)}</p>
      <p data-testid="status" className="text-lg text-muted">
        {describeStatus(challenge, now)}
      </p>
      {challenge.description && <p className="mt-3">{challenge.description}</p>}

      {status === 'open' && (
        <section className="mt-6">
          {!expired && <InviteLink challengeId={id} />}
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
      {status === 'settled' && (
        <p className="mt-6 text-2xl font-bold">{describeOutcome(challenge, you, friend)}</p>
      )}
      {finished && (
        <Button
          className="mt-6 w-full"
          disabled={pending !== null}
          onClick={() =>
            void run('settle', async () => {
              await finalizeChallenge(challenge);
              await refresh();
            })
          }
        >
          {pending === 'settle' ? 'Settling' : 'Settle challenge'}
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
        </section>
      )}
    </>
  );
}

/** Daily results are not available yet, so only future days are drawn. */
function toDays(_side: Side | null, challenge: Challenge): DayResult[] {
  return Array<DayResult>(challenge.durationDays).fill(null);
}

function describeOutcome(challenge: Challenge, you: Side | null, friend: Side | null) {
  const difference = (you?.successfulDays ?? 0) - (friend?.successfulDays ?? 0);
  if (difference === 0) return `It is a tie. You got your ${formatStake(challenge)} back.`;
  return difference > 0
    ? `You won ${formatStake(challenge, 2n)}.`
    : `${friend?.name} won ${formatStake(challenge, 2n)}.`;
}

function InviteLink({ challengeId }: { challengeId: string }) {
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
  return (
    <>
      <p className="font-semibold">Send this link to one friend:</p>
      <p data-testid="invite-link" className="mt-1 rounded-xl bg-white p-4 break-all">
        {link}
      </p>
      <Button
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
