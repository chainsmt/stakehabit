import { formatAmount } from './amount';
import type { Terms } from './api';
import { getLocale, t } from './language';

export function formatNumber(value: number): string {
  return value.toLocaleString(getLocale());
}

export function describeGoal(terms: Terms): string {
  const days = terms.durationDays === 1 ? '1 day' : `${terms.durationDays} days`;
  const target = `${formatNumber(terms.dailyTarget)} ${terms.targetUnit}`;
  return t(
    `${target} a day for ${days}`,
    `Günde ${target}, ${terms.durationDays} gün`,
  );
}

export function formatStake(terms: Terms, stakes = 1n): string {
  return `${formatAmount(BigInt(terms.stakeAmount) * stakes)} ${terms.token}`;
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleString(getLocale(), {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const UNITS = [
  ['day', 'gün', 86_400],
  ['hour', 'saat', 3_600],
  ['minute', 'dakika', 60],
  ['second', 'saniye', 1],
] as const;

/** The two largest units, like "2 days 3 hours". */
export function formatDuration(ms: number): string {
  let rest = Math.max(0, Math.ceil(ms / 1000));
  const first = UNITS.findIndex(([, , seconds]) => rest >= seconds);
  if (first === -1) return t('0 seconds', '0 saniye');
  const parts: string[] = [];
  for (const [unit, turkish, seconds] of UNITS.slice(first, first + 2)) {
    const count = Math.floor(rest / seconds);
    rest %= seconds;
    if (count > 0) {
      parts.push(
        t(`${count} ${unit}${count === 1 ? '' : 's'}`, `${count} ${turkish}`),
      );
    };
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
  if (practice && status === 'open') return t('The practice opponent is joining', 'Otomatik rakip katılıyor');
  switch (status) {
    case 'draft':
      return t('Not confirmed on Stellar yet', "Stellar'da henüz onaylanmadı");
    case 'open':
      return joinDeadline && Date.parse(joinDeadline) <= now
        ? t('The invitation expired before anyone joined', 'Kimse katılmadan davetin süresi doldu')
        : t(
            `Waiting for your friend until ${formatTime(joinDeadline!)}`,
            `Arkadaşın bekleniyor, son katılım: ${formatTime(joinDeadline!)}`,
          );
    case 'active':
      if (now < Date.parse(startAt!)) return t(`Starts ${formatTime(startAt!)}`, `Başlangıç: ${formatTime(startAt!)}`);
      if (now < Date.parse(endAt!)) return t(`Ends ${formatTime(endAt!)}`, `Bitiş: ${formatTime(endAt!)}`);
      return t('Finished. Results are being recorded on Stellar.', "Bitti. Sonuçlar Stellar'a kaydediliyor.");
    case 'settled':
      return t('Settled', 'Sonuçlandı');
    case 'cancelled':
      return t('Cancelled, stake refunded', 'İptal edildi, para geri verildi');
  }
}
