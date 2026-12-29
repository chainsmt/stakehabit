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
import { t } from '@/lib/language';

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
    <section aria-label={t('Statistics', 'İstatistikler')}>
      <Details
        rows={[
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
          [t('Best streak in a challenge', 'Bir düellodaki en iyi seri'), formatDays(stats.bestStreak)],
          [t('Won so far', 'Bugüne kadar kazanılan'), summarize(challenges, 0).won],
        ]}
      />
    </section>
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
      className="mt-10"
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
    <section className="mt-12">
      <h2 className="text-xl font-bold">{t('Close account', 'Hesabı kapat')}</h2>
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
    </section>
  );
}
