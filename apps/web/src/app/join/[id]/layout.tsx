import type { Metadata } from 'next';

const title = 'A friend challenged you';
const description =
  'Stake the same amount, keep the habit, and win the pool. Open the link to see the challenge.';

export const metadata: Metadata = {
  title: `${title} | StakeHabit`,
  description,
  openGraph: { title, description },
  // Invitations are for one person.
  robots: { index: false },
};

export default function JoinLayout({ children }: LayoutProps<'/join/[id]'>) {
  return children;
}
