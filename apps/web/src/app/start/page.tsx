'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { LanguageSwitch } from '@/components/language';
import { PasskeyForm } from '@/components/passkey-form';
import { Logo } from '@/components/site';
import { useWallet } from '@/components/wallet-provider';
import { t } from '@/lib/language';

export default function StartPage() {
  const { user } = useWallet();
  const router = useRouter();

  useEffect(() => {
    if (user) router.replace('/challenges');
  }, [user, router]);

  return (
    <main className="mx-auto max-w-md px-5 py-6">
      <div className="flex items-center justify-between">
        <Logo href={t('/', '/tr')} />
        <LanguageSwitch />
      </div>
      <h1 className="mt-10 text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">
        {t('Open your wallet', 'Cüzdanını aç')}
      </h1>
      <p className="mt-3 mb-8 text-lg text-muted">
        {t('Your fingerprint, face, or screen lock is the key. Then challenge a friend, or play a four-minute practice round alone.', 'Anahtarın parmak izin, yüzün ya da ekran kilidin. Sonra bir arkadaşına meydan oku ya da tek başına dört dakikalık bir deneme turu oyna.')}{' '}
        <Link
          href="/how-it-works"
          className="font-semibold text-ink underline underline-offset-4"
        >
          {t('How it works', 'Nasıl çalışır?')}
        </Link>
      </p>
      <PasskeyForm />
    </main>
  );
}
