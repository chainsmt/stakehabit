import type { Metadata, Viewport } from 'next';
import { Gabarito, Geist } from 'next/font/google';
import { LanguageProvider } from '@/components/language';
import { WalletProvider } from '@/components/wallet-provider';
import './globals.css';

// Only preloads the basic letters. The Turkish ones load when a page uses them.
const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
});

const gabarito = Gabarito({
  subsets: ['latin'],
  variable: '--font-gabarito',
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
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0d131d' },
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
      className={`${geist.variable} ${gabarito.variable}`}
      // The script below sets data-theme before React starts.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <WalletProvider>
          <LanguageProvider>{children}</LanguageProvider>
        </WalletProvider>
      </body>
    </html>
  );
}
