'use client';

import Link from 'next/link';
import { LegalLinks } from './legal-links';
import { buttonClass } from './button';
import { setLanguage, type Language } from '@/lib/language';
import { useWallet } from './wallet-provider';

const copy = {
  en: {
    demo: 'Live demo',
    guide: 'Four-minute guide',
    guideHref: '/try',
    feedback: 'Tell us what you think',
    how: 'How it works',
    start: 'Open the app',
    open: 'My challenges',
    theme: 'Change between light and dark',
    otherLanguage: 'Türkçe',
    note: 'Runs on Stellar Testnet. Stakes have no real value.',
  },
  tr: {
    demo: 'Canlı demo',
    guide: 'Dört dakikalık rehber',
    guideHref: '/dene',
    feedback: 'Fikrini yaz',
    how: 'Nasıl çalışır?',
    start: 'Uygulamayı aç',
    open: 'Düellolarım',
    theme: 'Açık ve koyu görünüm arasında geç',
    otherLanguage: 'English',
    note: 'Stellar Testnet üzerinde çalışır. Yatırılanların gerçek değeri yoktur.',
  },
};

export function Logo({ href }: { href: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight">
      <svg viewBox="0 0 64 64" className="size-8" fill="none" strokeWidth="13" aria-hidden>
        <path d="M58 10H22.5a11 11 0 0 0 0 22H32" className="stroke-you" />
        <path d="M6 54h35.5a11 11 0 0 0 0-22H32" className="stroke-ink" />
      </svg>
      StakeHabit
    </Link>
  );
}

export function SiteHeader({
  language = 'en',
  otherHref,
}: {
  language?: Language;
  /** Where this page is in the other language, if it is anywhere. */
  otherHref?: string;
}) {
  const { user } = useWallet();
  const text = copy[language];
  return (
    <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
      <Logo href={language === 'tr' ? '/tr' : '/'} />
      <nav className="flex items-center gap-1 font-medium sm:gap-3">
        <Link
          href="/demo"
          className="hidden min-h-11 items-center px-2 text-muted hover:text-ink md:flex"
        >
          {text.demo}
        </Link>
        <Link
          href="/how-it-works"
          className="hidden min-h-11 items-center px-2 text-muted hover:text-ink sm:flex"
        >
          {text.how}
        </Link>
        {otherHref && (
          <Link
            href={otherHref}
            hrefLang={language === 'tr' ? 'en' : 'tr'}
            onClick={() => setLanguage(language === 'tr' ? 'en' : 'tr')}
            className="flex min-h-11 items-center px-2 text-muted hover:text-ink"
          >
            {text.otherLanguage}
          </Link>
        )}
        <ThemeToggle label={text.theme} />
        <Link
          href={user ? '/challenges' : '/start'}
          className={`max-sm:hidden ${buttonClass('secondary')}`}
        >
          {user ? text.open : text.start}
        </Link>
      </nav>
    </header>
  );
}

export function ThemeToggle({ label }: { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="grid size-11 place-items-center rounded-xl text-muted hover:text-ink"
      onClick={() => {
        const root = document.documentElement;
        const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
        root.dataset.theme = theme;
        try {
          localStorage.setItem('theme', theme);
        } catch {
          // Private windows can refuse storage. The choice then lasts for this page.
        }
      }}
    >
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
      </svg>
    </button>
  );
}

export function SiteFooter({ language = 'en' }: { language?: Language }) {
  const text = copy[language];
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-10 gap-y-4 px-5 py-8 sm:px-8">
        <div>
          <Logo href={language === 'tr' ? '/tr' : '/'} />
          <p className="mt-2 text-muted">{text.note}</p>
        </div>
        <p className="text-muted">
          <Link href="/demo" className="underline underline-offset-4">
            {text.demo}
          </Link>
          ,{' '}
          <Link href={text.guideHref} className="underline underline-offset-4">
            {text.guide}
          </Link>
          ,{' '}
          <Link href="/how-it-works" className="underline underline-offset-4">
            {text.how.replace('?', '')}
          </Link>
          ,{' '}
          <Link href="/feedback" className="underline underline-offset-4">
            {text.feedback}
          </Link>
          , <LegalLinks language={language} />
        </p>
      </div>
    </footer>
  );
}

/** The main action of the landing page. Signed-in people go on where they were. */
export function StartLink({ start, open }: { start: string; open: string }) {
  const { user } = useWallet();
  return (
    <Link
      href={user ? '/challenges' : '/start'}
      className={`min-h-14 px-7 text-lg ${buttonClass('dark')}`}
    >
      {user ? open : start}
    </Link>
  );
}
