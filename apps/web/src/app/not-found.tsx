'use client';

import Link from 'next/link';
import { buttonClass } from '@/components/button';
import { Logo } from '@/components/site';
import { t } from '@/lib/language';

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-5 py-6">
      <Logo href={t('/', '/tr')} />
      <h1 className="mt-8 text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">
        {t('This page does not exist', 'Böyle bir sayfa yok')}
      </h1>
      <p className="mt-3 text-lg">
        {t('Check the link. If a friend sent it, ask them to send it again.', 'Linki kontrol et. Bir arkadaşın gönderdiyse tekrar göndermesini iste.')}
      </p>
      <Link href={t('/', '/tr')} className={`mt-6 ${buttonClass()}`}>
        {t('Open StakeHabit', "StakeHabit'i aç")}
      </Link>
    </main>
  );
}
