import type { Metadata } from 'next';
import { Guide } from '@/components/guide';

const title = "StakeHabit'i dört dakikada dene";
const description = 'Ücretsiz test parasıyla tek başına bir tur oyna, sonra fikrini söyle. Bütün adımlar resimli.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/dene', languages: { en: '/try', tr: '/dene' } },
  // Replaces the values of the layout, so the picture has to be named again.
  openGraph: {
    siteName: 'StakeHabit',
    title,
    description,
    type: 'website',
    images: '/opengraph-image.png',
  },
};

export default function TurkishTryPage() {
  return <Guide language="tr" />;
}
