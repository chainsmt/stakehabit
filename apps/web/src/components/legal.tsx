import type { ReactNode } from 'react';
import type { Language } from '@/lib/language';
import { SiteFooter, SiteHeader } from './site';

export function LegalPage({
  title,
  updated,
  sections,
  language = 'en',
}: {
  title: string;
  updated?: string;
  language?: Language;
  sections: [heading: string, body: ReactNode][];
}) {
  return (
    <div lang={language}>
    <SiteHeader language={language} />
    <main className="mx-auto max-w-xl px-5 pt-6 pb-20 text-lg">
      <h1 className="text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">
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
    <SiteFooter language={language} />
    </div>
  );
}
