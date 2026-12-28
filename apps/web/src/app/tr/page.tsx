import type { Metadata } from 'next';
import { Landing } from '@/components/landing';
import { tr } from '@/lib/landing';

export const metadata: Metadata = {
  title: 'StakeHabit: ya alışkanlığını sürdür ya arkadaşına öde',
  description: tr.intro,
  alternates: { canonical: '/tr', languages: { en: '/', tr: '/tr' } },
};

export default function TurkishHomePage() {
  return <Landing copy={tr} language="tr" />;
}
