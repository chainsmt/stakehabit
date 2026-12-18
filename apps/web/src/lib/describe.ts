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
  const { status, joinDeadline, startAt, endAt } = terms;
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
