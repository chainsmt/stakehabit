import { getLocale, t } from './language';
const DECIMALS = 7;

/** Formats an amount in the smallest unit, e.g. 105000000n as "10.5". */
export function formatAmount(units: bigint): string {
  const [whole = '', fraction] = toDecimal(units).split('.');
  const grouped = BigInt(whole).toLocaleString(getLocale());
  return fraction ? `${grouped}${t('.', ',')}${fraction}` : grouped;
}

/** Like formatAmount, but always as a number that a form field accepts. */
export function toDecimal(units: bigint): string {
  const digits = units.toString().padStart(DECIMALS + 1, '0');
  const whole = digits.slice(0, -DECIMALS);
  const fraction = digits.slice(-DECIMALS).replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : whole;
}

/** Parses "10.5" into the smallest unit, or returns null when invalid. */
export function parseAmount(text: string): bigint | null {
  const match = /^(\d{1,12})(?:\.(\d{1,7}))?$/.exec(
    text.trim().replace(t('.', ','), '.'),
  );
  if (!match) return null;
  const [, whole = '', fraction = ''] = match;
  return BigInt(whole + fraction.padEnd(DECIMALS, '0'));
}
