import type { Metadata } from 'next';
import { Guide } from '@/components/guide';

const title = 'Try StakeHabit in three minutes';
const description = 'Play one round alone with free test money, then tell us what you think. Every step with pictures.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/try', languages: { en: '/try', tr: '/dene' } },
  // Replaces the values of the layout, so the picture has to be named again.
  openGraph: {
    siteName: 'StakeHabit',
    title,
    description,
    type: 'website',
    images: '/opengraph-image.png',
  },
};

export default function TryPage() {
  return <Guide language="en" />;
}
