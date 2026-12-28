'use client';

import { useEffect } from 'react';
import { Button } from '@/components/button';
import { Logo } from '@/components/site';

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
      <Logo href="/" />
      <h1 className="mt-8 text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">
        This page stopped working
      </h1>
      <p className="mt-3 text-lg">
        Your stakes are safe in the contract. Try again, or reload the page.
      </p>
      <Button className="mt-6" onClick={reset}>
        Try again
      </Button>
    </main>
  );
}
