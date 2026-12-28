import Link from 'next/link';

const linkClass = 'underline underline-offset-4';

export function LegalLinks() {
  return (
    <>
      <Link href="/terms" className={linkClass}>
        Terms of Service
      </Link>{' '}
      and{' '}
      <Link href="/privacy" className={linkClass}>
        Privacy Policy
      </Link>
    </>
  );
}
