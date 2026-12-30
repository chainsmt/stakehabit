'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { buttonClass } from '@/components/button';
import { Entry } from '@/components/entry';
import { ErrorMessage } from '@/components/field';
import { PasskeyForm } from '@/components/passkey-form';
import { StartPractice } from '@/components/practice-round';
import { Loading, PageTitle } from '@/components/ui';
import { useWallet } from '@/components/wallet-provider';
import duel from '@/images/duel.webp';
import { t } from '@/lib/language';
import { useChallenges } from '@/lib/store';

/** From a shared link to a running practice round, without a detour. */
export default function PlayPage() {
  const { user } = useWallet();
  useEffect(() => {
    document.title = `${t('Practice round', 'Deneme turu')} | StakeHabit`;
  }, []);
  return (
    <Entry picture={duel}>
      {user === undefined && <Loading blocks={['h-10 w-3/4', 'h-24', 'h-12']} />}
      {user === null && (
        <>
          <Step now={1} />
          <PageTitle>{t('Open your wallet', 'Cüzdanını aç')}</PageTitle>
          <p className="mt-3 mb-8 text-lg text-muted">
            {t('Your device asks for your fingerprint, face, or screen lock twice. No password, no email, no real money.', 'Cihazın parmak izini, yüzünü ya da ekran kilidini iki kez ister. Şifre, e-posta ve gerçek para yok.')}
          </p>
          <PasskeyForm />
        </>
      )}
      {user && <Ready address={user.address} />}
    </Entry>
  );
}

function Ready({ address }: { address: string }) {
  const { value: challenges, error } = useChallenges(address);
  if (!challenges && !error) return <Loading blocks={['h-10 w-3/4', 'h-24', 'h-12']} />;
  const running = challenges?.find(
    ({ practice, status }) => practice && (status === 'open' || status === 'active'),
  );
  if (running) {
    return (
      <>
        <PageTitle>{t('Your round is still running', 'Turun hâlâ sürüyor')}</PageTitle>
        <Link href={`/challenges/${running.id}`} className={`mt-6 w-full ${buttonClass()}`}>
          {t('Go back to the round', 'Tura dön')}
        </Link>
      </>
    );
  }
  return (
    <>
      <Step now={2} />
      <PageTitle>{t('Your wallet is ready. Play one round.', 'Cüzdanın hazır. Bir tur oyna.')}</PageTitle>
      <ol className="mt-5 mb-7 list-decimal space-y-2 pl-6 text-lg">
        <li>{t('You and an automatic opponent stake 5 test XLM each.', 'Sen ve otomatik rakip 5’er test XLM yatırırsınız.')}</li>
        <li>{t('One day lasts one minute. You enter one number.', 'Bir gün bir dakika sürer. Tek bir sayı girersin.')}</li>
        <li>{t('While the payout is on its way, you answer one question.', 'Ödeme yoldayken tek bir soruyu yanıtlarsın.')}</li>
      </ol>
      <ErrorMessage>{error}</ErrorMessage>
      <StartPractice address={address} prepare />
    </>
  );
}

function Step({ now }: { now: number }) {
  return (
    <p className="mb-2 font-medium text-muted">
      {t(`Step ${now} of 2`, `Adım ${now} / 2`)}
    </p>
  );
}
