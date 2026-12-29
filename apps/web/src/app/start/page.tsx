'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Entry } from '@/components/entry';
import { PasskeyForm } from '@/components/passkey-form';
import { PageTitle } from '@/components/ui';
import { useWallet } from '@/components/wallet-provider';
import duel from '@/images/duel.webp';
import { t } from '@/lib/language';

export default function StartPage() {
  const { user } = useWallet();
  const router = useRouter();

  useEffect(() => {
    if (user) router.replace('/challenges');
  }, [user, router]);

  return (
    <Entry picture={duel}>
      <PageTitle>{t('Open your wallet', 'Cüzdanını aç')}</PageTitle>
      <p className="mt-3 mb-8 text-lg text-muted">
        {t('Your fingerprint, face, or screen lock is the key. Then challenge a friend, or play a four-minute practice round alone.', 'Anahtarın parmak izin, yüzün ya da ekran kilidin. Sonra bir arkadaşına meydan oku ya da tek başına dört dakikalık bir deneme turu oyna.')}{' '}
        <Link
          href={t('/try', '/dene')}
          className="font-semibold text-ink underline underline-offset-4"
        >
          {t('Show me the steps', 'Adımları göster')}
        </Link>
      </p>
      <PasskeyForm />
    </Entry>
  );
}
