'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import type { User } from '@/lib/api';
import { LanguageSwitch } from './language';
import { LegalLinks } from './legal-links';
import { Logo, ThemeToggle } from './site';
import { useWallet } from './wallet-provider';
import { t } from '@/lib/language';

/** Page frame for signed-in screens. Everyone else goes to the start page. */
export function SignedIn({
  children,
}: {
  children: (user: User) => ReactNode;
}) {
  const { user } = useWallet();
  const router = useRouter();

  useEffect(() => {
    if (user === null) router.replace('/start');
  }, [user, router]);

  if (!user) return null;
  return (
    <div className="mx-auto max-w-xl px-5 py-6">
      <header className="mb-8 flex items-center justify-between">
        <Logo href="/challenges" />
        <nav className="flex items-center gap-1">
          <NavLink href="/wallet">{t('Wallet', 'Cüzdan')}</NavLink>
          <NavLink href="/profile">{t('Profile', 'Profil')}</NavLink>
          <ThemeToggle label={t('Change between light and dark', 'Açık ve koyu görünüm arasında geç')} />
        </nav>
      </header>
      <main>{children(user)}</main>
      <footer className="mt-16 text-muted">
        <Link href="/how-it-works" className="underline underline-offset-4">
          {t('How it works', 'Nasıl çalışır')}
        </Link>
        , <LegalLinks />
        <div className="mt-2 -ml-2">
          <LanguageSwitch />
        </div>
      </footer>
    </div>
  );
}

function NavLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      href={href}
      className="flex min-h-11 items-center px-2 font-medium text-muted hover:text-ink"
    >
      {children}
    </Link>
  );
}
