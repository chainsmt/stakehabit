import type { StaticImageData } from 'next/image';
import minutes from '@/images/minutes.webp';
import pages from '@/images/pages.webp';
import pushUps from '@/images/push-ups.webp';
import duel from '@/images/duel.webp';
import water from '@/images/water.webp';
import { t } from './language';

const PICTURES: Record<string, StaticImageData> = {
  reading: pages,
  fitness: pushUps,
  study: minutes,
  health: water,
};

export const getPicture = (category: string): StaticImageData =>
  PICTURES[category] ?? duel;

export interface Habit {
  category: string;
  label: string;
  title: string;
  dailyTarget: string;
  targetUnit: string;
}

/** Starting points for a new challenge. Every value can be changed. */
export const getHabits = (): Habit[] => [
  {
    category: 'reading',
    label: t('Read', 'Kitap oku'),
    title: t('Read every day', 'Her gün oku'),
    dailyTarget: '20',
    targetUnit: t('pages', 'sayfa'),
  },
  {
    category: 'fitness',
    label: t('Exercise', 'Spor yap'),
    title: t('Push-ups', 'Şınav'),
    dailyTarget: '30',
    targetUnit: t('push-ups', 'şınav'),
  },
  {
    category: 'study',
    label: t('Study', 'Ders çalış'),
    title: t('Study every day', 'Her gün ders'),
    dailyTarget: '45',
    targetUnit: t('minutes', 'dakika'),
  },
  {
    category: 'health',
    label: t('Drink water', 'Su iç'),
    title: t('Drink water', 'Su iç'),
    dailyTarget: '8',
    targetUnit: t('glasses', 'bardak'),
  },
  {
    category: 'other',
    label: t('Something else', 'Başka bir şey'),
    title: '',
    dailyTarget: '',
    targetUnit: '',
  },
];

export function describeCategory(category: string): string {
  const names: Record<string, string> = {
    fitness: t('Fitness', 'Spor'),
    reading: t('Reading', 'Okuma'),
    study: t('Study', 'Ders'),
    health: t('Health', 'Sağlık'),
  };
  return names[category] ?? t('Other', 'Diğer');
}
