'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ComponentType, type ReactNode } from 'react';
import { formatAmount } from '@/lib/amount';
import type { User } from '@/lib/api';
import { t } from '@/lib/language';
import { useBalances } from '@/lib/store';
import { buttonClass } from './button';
import { DuelIcon, PersonIcon, PlusIcon, WalletIcon } from './icons';
import { LanguageSwitch } from './language';
import { LegalLinks } from './legal-links';
import { Logo, ThemeToggle } from './site';
import { Loading } from './ui';
import { useWallet } from './wallet-provider';

interface Tab {
  href: string;
  label: string;
  icon: ComponentType;
}

const getTabs = (): Tab[] => [
  { href: '/challenges', label: t('Challenges', 'Düellolar'), icon: DuelIcon },
  { href: '/challenges/new', label: t('New', 'Yeni'), icon: PlusIcon },
  { href: '/wallet', label: t('Wallet', 'Cüzdan'), icon: WalletIcon },
  { href: '/profile', label: t('Profile', 'Profil'), icon: PersonIcon },
];

/** Page frame for signed-in screens. Everyone else goes to the start page. */
export function SignedIn({
  title,
  children,
}: {
  /** Shown in the browser tab. */
  title: string;
  children: (user: User) => ReactNode;
}) {
  const { user } = useWallet();
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    if (user === null) router.replace('/start');
  }, [user, router]);
  useEffect(() => {
    document.title = `${title} | StakeHabit`;
  }, [title]);

  const tabs = getTabs();
  const current = path === '/challenges/new'
    ? path
    : tabs.find(({ href }) => path.startsWith(href))?.href;
  return (
    <div className="flex min-h-dvh flex-col pb-20 md:pb-0">
      <header className="sticky top-0 z-10 border-b border-line bg-paper">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-5 sm:px-8">
          <Logo href="/challenges" />
          <nav aria-label={t('Main', 'Ana menü')} className="ml-6 hidden h-full gap-1 md:flex">
            {tabs
              .filter(({ href }) => href !== '/challenges/new')
              .map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  aria-current={current === href ? 'page' : undefined}
                  className="flex items-center border-y-2 border-transparent px-3 font-medium text-muted transition-colors hover:text-ink aria-[current=page]:border-b-you aria-[current=page]:text-ink"
                >
                  {label}
                </Link>
              ))}
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {user && <Balance address={user.address} />}
            <ThemeToggle
              label={t('Change between light and dark', 'Açık ve koyu görünüm arasında geç')}
            />
            <Link href="/challenges/new" className={`max-md:hidden ${buttonClass()}`}>
              {t('Create challenge', 'Düello oluştur')}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 md:py-10">
        {user ? children(user) : <Loading />}
      </main>

      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-6 text-sm text-muted sm:px-8">
        <p>
          {t('Runs on Stellar Testnet. Stakes have no real value.', 'Stellar Testnet üzerinde çalışır. Yatırılanların gerçek değeri yoktur.')}{' '}
          <Link href="/how-it-works" className="underline underline-offset-4">
            {t('How it works', 'Nasıl çalışır')}
          </Link>
          , <LegalLinks />
        </p>
        <div className="flex items-center gap-2">
          <Link
            href="/feedback"
            className="flex min-h-11 items-center px-2 font-medium text-ink underline underline-offset-4"
          >
            {t('Tell us what you think', 'Fikrini yaz')}
          </Link>
          <LanguageSwitch />
        </div>
      </footer>

      <nav
        aria-label={t('Main', 'Ana menü')}
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {tabs.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={current === href ? 'page' : undefined}
            className="flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted -outline-offset-4 aria-[current=page]:text-you"
          >
            <Icon />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

function Balance({ address }: { address: string }) {
  const { value } = useBalances(address);
  if (!value) return null;
  const text = `${formatAmount(value.XLM)} XLM`;
  return (
    <Link
      href="/wallet"
      aria-label={t(`Balance: ${text}`, `Bakiye: ${text}`)}
      className="flex min-h-11 items-center rounded-xl px-2 font-semibold whitespace-nowrap tabular-nums hover:bg-surface"
    >
      {text}
    </Link>
  );
}
