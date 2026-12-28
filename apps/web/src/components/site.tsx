'use client';

import Link from 'next/link';
import { LegalLinks } from './legal-links';
import { buttonClass } from './button';
import { useWallet } from './wallet-provider';

const copy = {
  en: {
    how: 'How it works',
    start: 'Start',
    open: 'My challenges',
    theme: 'Change between light and dark',
    otherLanguage: 'Türkçe',
    note: 'Runs on Stellar Testnet. Stakes have no real value.',
  },
  tr: {
    how: 'Nasıl çalışır?',
    start: 'Başla',
    open: 'Düellolarım',
    theme: 'Açık ve koyu görünüm arasında geç',
    otherLanguage: 'English',
    note: 'Stellar Testnet üzerinde çalışır. Yatırılanların gerçek değeri yoktur.',
  },
};
export type Language = keyof typeof copy;

export function Logo({ href }: { href: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 text-xl font-bold">
      <svg viewBox="0 0 64 64" className="size-8" aria-hidden>
        <rect width="64" height="64" rx="14" className="fill-night dark:fill-surface" />
        <path d="M8 16h18v8H8zM8 28h18v8H8zM8 40h18v8H8z" fill="#6f87ff" />
        <path d="M38 16h18v8H38zM38 40h18v8H38z" className="fill-rival" />
        <circle cx="32" cy="32" r="9" className="fill-pool" />
      </svg>
      StakeHabit
    </Link>
  );
}

export function SiteHeader({
  language = 'en',
  translated = false,
}: {
  language?: Language;
  /** Whether this page exists in the other language. */
  translated?: boolean;
}) {
  const { user } = useWallet();
  const text = copy[language];
  return (
    <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
      <Logo href={language === 'tr' ? '/tr' : '/'} />
      <nav className="flex items-center gap-1 font-semibold sm:gap-3">
        {language === 'en' && (
          <Link
            href="/how-it-works"
            className="hidden min-h-11 items-center px-2 underline-offset-4 hover:underline sm:flex"
          >
            {text.how}
          </Link>
        )}
        {translated && (
          <Link
            href={language === 'tr' ? '/' : '/tr'}
            hrefLang={language === 'tr' ? 'en' : 'tr'}
            className="flex min-h-11 items-center px-2 underline-offset-4 hover:underline"
          >
            {text.otherLanguage}
          </Link>
        )}
        <ThemeToggle label={text.theme} />
        <Link
          href={user ? '/challenges' : '/start'}
          className={`max-sm:hidden ${buttonClass()}`}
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
      className="grid size-11 place-items-center rounded-full hover:bg-surface"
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
    <footer className="border-t-2 border-line">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-10 gap-y-4 px-5 py-8 sm:px-8">
        <div>
          <Logo href={language === 'tr' ? '/tr' : '/'} />
          <p className="mt-2 text-muted">{text.note}</p>
        </div>
        <p className="text-muted">
          <Link href="/how-it-works" className="underline underline-offset-4">
            {copy.en.how}
          </Link>
          , <LegalLinks />
        </p>
      </div>
    </footer>
  );
}

/** The main action of the landing page. Signed-in people go on where they were. */
export function StartLink({
  start,
  open,
  onPool = false,
}: {
  start: string;
  open: string;
  /** On the pool color, the button looks the same in both themes. */
  onPool?: boolean;
}) {
  const { user } = useWallet();
  return (
    <Link
      href={user ? '/challenges' : '/start'}
      className={
        onPool
          ? 'inline-flex min-h-14 items-center rounded-full bg-night px-8 py-3 text-xl font-semibold text-white hover:bg-black'
          : `min-h-14 px-8 text-xl ${buttonClass()}`
      }
    >
      {user ? open : start}
    </Link>
  );
}
