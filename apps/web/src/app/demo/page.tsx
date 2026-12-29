import type { Metadata } from 'next';
import { Showcase } from '@/components/showcase';

export const metadata: Metadata = {
  title: 'Watch a whole duel | StakeHabit',
  description:
    'Press start and watch two players open wallets, stake, check in, and get paid on Stellar Testnet.',
};

export default function DemoPage() {
  return <Showcase />;
}
