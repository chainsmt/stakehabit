import Link from 'next/link';
import { buttonClass } from '@/components/button';

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-5 py-6">
      <p className="text-xl font-bold">StakeHabit</p>
      <h1 className="mt-8 font-score text-6xl leading-none font-extrabold">
        This page does not exist
      </h1>
      <p className="mt-3 text-lg">
        Check the link. If a friend sent it, ask them to send it again.
      </p>
      <Link href="/" className={`mt-6 ${buttonClass()}`}>
        Open StakeHabit
      </Link>
    </main>
  );
}
