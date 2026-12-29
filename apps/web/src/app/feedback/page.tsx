import type { Metadata } from 'next';
import { FeedbackPage } from '@/components/feedback-page';

export const metadata: Metadata = { title: 'Tell us what you think | StakeHabit' };

export default function Page() {
  return <FeedbackPage />;
}
