import { formatAmount } from './amount';
import type { Terms } from './api';

export function describeGoal(terms: Terms): string {
  const days = terms.durationDays === 1 ? '1 day' : `${terms.durationDays} days`;
  return `${terms.dailyTarget.toLocaleString('en-US')} ${terms.targetUnit} a day for ${days}`;
}

export function formatStake(terms: Terms, stakes = 1n): string {
  return `${formatAmount(BigInt(terms.stakeAmount) * stakes)} ${terms.token}`;
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const UNITS = [
  ['day', 86_400],
  ['hour', 3_600],
  ['minute', 60],
  ['second', 1],
] as const;

/** The two largest units, like "2 days 3 hours". */
export function formatDuration(ms: number): string {
  let rest = Math.max(0, Math.ceil(ms / 1000));
  const first = UNITS.findIndex(([, seconds]) => rest >= seconds);
  if (first === -1) return '0 seconds';
  const parts: string[] = [];
  for (const [unit, seconds] of UNITS.slice(first, first + 2)) {
    const count = Math.floor(rest / seconds);
    rest %= seconds;
    if (count > 0) parts.push(`${count} ${unit}${count === 1 ? '' : 's'}`);
  }
  return parts.join(' ');
}

/** Zero-based day that is open for check-ins, with its closing time. */
export function getOpenDay(
  { status, startAt, endAt, durationDays }: Terms,
  now: number,
): { index: number; closesAt: number } | null {
  if (status !== 'active' || !startAt || !endAt) return null;
  const start = Date.parse(startAt);
  const length = (Date.parse(endAt) - start) / durationDays;
  const index = Math.floor((now - start) / length);
  if (index < 0 || index >= durationDays) return null;
  return { index, closesAt: start + (index + 1) * length };
}

export function describeStatus(terms: Terms, now: number): string {
  const { status, joinDeadline, startAt, endAt, practice } = terms;
  if (practice && status === 'open') return 'The practice opponent is joining';
  switch (status) {
    case 'draft':
      return 'Not confirmed on Stellar yet';
    case 'open':
      return joinDeadline && Date.parse(joinDeadline) <= now
        ? 'The invitation expired before anyone joined'
        : `Waiting for your friend until ${formatTime(joinDeadline!)}`;
    case 'active':
      if (now < Date.parse(startAt!)) return `Starts ${formatTime(startAt!)}`;
      if (now < Date.parse(endAt!)) return `Ends ${formatTime(endAt!)}`;
      return 'Finished. Results are being recorded on Stellar.';
    case 'settled':
      return 'Settled';
    case 'cancelled':
      return 'Cancelled, stake refunded';
  }
}
