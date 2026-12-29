'use client';

import { useEffect } from 'react';
import { Button } from '@/components/button';
import { Logo } from '@/components/site';
import { t } from '@/lib/language';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  useEffect(() => console.error('The page crashed', error), [error]);
  return (
    <main className="mx-auto max-w-xl px-5 py-6">
      <Logo href={t('/', '/tr')} />
      <h1 className="mt-8 text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">
        {t('This page stopped working', 'Bu sayfa çalışmayı durdurdu')}
      </h1>
      <p className="mt-3 text-lg">
        {t('Your stakes are safe in the contract. Try again, or reload the page.', 'Yatırdıkların sözleşmede güvende. Tekrar dene ya da sayfayı yenile.')}
      </p>
      <Button className="mt-6" onClick={reset}>
        {t('Try again', 'Tekrar dene')}
      </Button>
    </main>
  );
}
