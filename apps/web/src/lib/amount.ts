const DECIMALS = 7;

/** Formats an amount in the smallest unit, e.g. 105000000n as "10.5". */
export function formatAmount(units: bigint): string {
  const digits = units.toString().padStart(DECIMALS + 1, '0');
  const whole = BigInt(digits.slice(0, -DECIMALS)).toLocaleString('en-US');
  const fraction = digits.slice(-DECIMALS).replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : whole;
}
