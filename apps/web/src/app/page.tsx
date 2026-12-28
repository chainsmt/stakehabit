import type { Metadata } from 'next';
import { Landing } from '@/components/landing';
import { en } from '@/lib/landing';

export const metadata: Metadata = {
  title: 'StakeHabit: keep the habit or pay your friend',
  description: en.intro,
  alternates: { canonical: '/', languages: { en: '/', tr: '/tr' } },
};

export default function HomePage() {
  return <Landing copy={en} language="en" />;
}
