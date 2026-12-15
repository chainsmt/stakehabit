import type { Metadata, Viewport } from 'next';
import { Sofia_Sans, Sofia_Sans_Extra_Condensed } from 'next/font/google';
import { WalletProvider } from '@/components/wallet-provider';
import './globals.css';

const sofia = Sofia_Sans({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-sofia',
});
const sofiaCondensed = Sofia_Sans_Extra_Condensed({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-sofia-condensed',
});

export const metadata: Metadata = {
  title: 'StakeHabit',
  description: 'Stake on your habits against a friend.',
};

export const viewport: Viewport = { themeColor: '#e8eef6' };

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${sofia.variable} ${sofiaCondensed.variable}`}
    >
      <body>
        <WalletProvider>{children}</WalletProvider>
      </body>
    </html>
  );
}
