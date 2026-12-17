'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { buttonClass } from '@/components/button';
import { ErrorMessage } from '@/components/field';
import { SignedIn } from '@/components/signed-in';
import { api, type Challenge } from '@/lib/api';
import { describeStatus, formatStake } from '@/lib/describe';
import { useAction } from '@/lib/use-action';

export default function ChallengesPage() {
  return <SignedIn>{() => <ChallengeList />}</SignedIn>;
}

function ChallengeList() {
  const [challenges, setChallenges] = useState<Challenge[]>();
  const { error, run } = useAction();
  useEffect(
    () => void run('load', async () => setChallenges(await api.challenges())),
    [run],
  );

  return (
    <>
      <h1 className="font-score text-6xl font-extrabold">Challenges</h1>
      {challenges?.length === 0 && (
        <p className="mt-3 text-lg text-muted">
          Pick a daily goal, stake on it, and send the link to a friend.
        </p>
      )}
      <Link href="/challenges/new" className={`mt-5 w-full ${buttonClass()}`}>
        Create challenge
      </Link>
      <ErrorMessage>{error}</ErrorMessage>
      <ul className="mt-8 divide-y-2 divide-line border-line not-empty:border-y-2">
        {challenges?.map((challenge) => (
          <li key={challenge.id}>
            <Link
              href={`/challenges/${challenge.id}`}
              className="flex items-center justify-between gap-4 py-4 hover:bg-white"
            >
              <span className="min-w-0">
                <span className="block truncate text-lg font-semibold">
                  {challenge.title}
                </span>
                <span className="block text-muted">
                  {describeStatus(challenge, Date.now())}
                </span>
              </span>
              <span className="rounded-full bg-pool px-3 py-1 font-bold whitespace-nowrap">
                {formatStake(challenge, 2n)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
