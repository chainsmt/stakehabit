'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/button';
import { Details } from '@/components/details';
import { ErrorMessage, Field } from '@/components/field';
import { Reminders } from '@/components/reminders';
import { SignedIn } from '@/components/signed-in';
import { useWallet } from '@/components/wallet-provider';
import { api, type Challenge, type User } from '@/lib/api';
import { getStats } from '@/lib/stats';
import { summarize } from '@/lib/summary';
import { useAction } from '@/lib/use-action';

export default function ProfilePage() {
  return <SignedIn>{(user) => <Profile user={user} />}</SignedIn>;
}

function Profile({ user }: { user: User }) {
  const [challenges, setChallenges] = useState<Challenge[]>();
  const { error, run } = useAction();
  useEffect(
    () => void run('load', async () => setChallenges(await api.challenges())),
    [run],
  );

  return (
    <>
      <h1 className="text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl break-words">
        {user.name}
      </h1>
      {challenges && <Statistics challenges={challenges} />}
      <ErrorMessage>{error}</ErrorMessage>
      <Reminders />
      <Rename user={user} />
      <CloseAccount />
    </>
  );
}

function Statistics({ challenges }: { challenges: Challenge[] }) {
  const stats = getStats(challenges);
  return (
    <section aria-label="Statistics">
      <Details
        rows={[
          ['Challenges won', stats.won],
          ['Challenges tied', stats.tied],
          ['Challenges lost', stats.lost],
          [
            'Successful days',
            `${stats.successfulDays} of ${stats.recordedDays}`,
          ],
          ['Best streak in a challenge', formatDays(stats.bestStreak)],
          ['Won so far', summarize(challenges, 0).won],
        ]}
      />
    </section>
  );
}

function formatDays(days: number): string {
  return days === 1 ? '1 day' : `${days} days`;
}

function Rename({ user }: { user: User }) {
  const { rename } = useWallet();
  const [name, setName] = useState(user.name);
  const { pending, error, run } = useAction();
  return (
    <form
      className="mt-10"
      onSubmit={(event) => {
        event.preventDefault();
        void run('rename', () => rename(name.trim()));
      }}
    >
      <Field
        label="Your name"
        required
        pattern=".*\S.*"
        maxLength={40}
        autoComplete="nickname"
        hint="Your friends see it in shared challenges."
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Button
        type="submit"
        variant="secondary"
        className="mt-3"
        disabled={pending !== null || name.trim() === user.name}
      >
        {pending ? 'Saving' : 'Save name'}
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
    <section className="mt-12">
      <h2 className="text-xl font-bold">Close account</h2>
      <p className="mt-1">
        This permanently erases your name, check-in numbers, and notes.
        Finished challenges stay visible to your friends without your name.
        Your wallet and its balance stay on Stellar, controlled by your
        Passkey.
      </p>
      <div className="mt-3 flex flex-wrap gap-3">
        {confirming ? (
          <>
            <Button
              disabled={pending !== null}
              onClick={() => void run('close', closeAccount)}
            >
              {pending ? 'Closing' : 'Erase my data'}
            </Button>
            <Button
              variant="secondary"
              disabled={pending !== null}
              onClick={() => setConfirming(false)}
            >
              Keep account
            </Button>
          </>
        ) : (
          <Button variant="secondary" onClick={() => setConfirming(true)}>
            Close account
          </Button>
        )}
      </div>
      <ErrorMessage>{error}</ErrorMessage>
    </section>
  );
}
