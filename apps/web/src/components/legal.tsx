import Link from 'next/link';
import type { ReactNode } from 'react';

const linkClass = 'underline underline-offset-4';

export function LegalLinks() {
  return (
    <>
      <Link href="/terms" className={linkClass}>
        Terms of Service
      </Link>{' '}
      and{' '}
      <Link href="/privacy" className={linkClass}>
        Privacy Policy
      </Link>
    </>
  );
}

export function LegalPage({
  title,
  updated,
  sections,
}: {
  title: string;
  updated?: string;
  sections: [heading: string, body: ReactNode][];
}) {
  return (
    <main className="mx-auto max-w-xl px-5 py-6 text-lg">
      <Link href="/" className="text-xl font-bold">
        StakeHabit
      </Link>
      <h1 className="mt-8 font-score text-6xl leading-none font-extrabold">
        {title}
      </h1>
      {updated && (
        <p className="mt-3 text-muted">Last updated {updated}</p>
      )}
      {sections.map(([heading, body]) => (
        <section key={heading} className="mt-8">
          <h2 className="text-xl font-bold">{heading}</h2>
          <div className="mt-2 space-y-3">{body}</div>
        </section>
      ))}
    </main>
  );
}
