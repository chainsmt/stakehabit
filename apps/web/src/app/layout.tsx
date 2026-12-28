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
  metadataBase: new URL(
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'http://localhost:3000',
  ),
  title: 'StakeHabit',
  description: 'Stake on your habits against a friend.',
  openGraph: {
    siteName: 'StakeHabit',
    title: 'Keep the habit or pay your friend',
    description: 'Stake on your habits against a friend.',
    type: 'website',
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#e8eef6' },
    { media: '(prefers-color-scheme: dark)', color: '#0e1730' },
  ],
};

// Runs before the first paint, so the page never flashes in the wrong theme.
const themeScript = `(() => {
  let theme;
  try { theme = localStorage.getItem('theme'); } catch {}
  document.documentElement.dataset.theme =
    theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
})()`;

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${sofia.variable} ${sofiaCondensed.variable}`}
      // The script below sets data-theme before React starts.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <WalletProvider>{children}</WalletProvider>
      </body>
    </html>
  );
}
