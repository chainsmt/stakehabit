import { expect, test } from 'vitest';
import { formatAmount } from './amount';

test.each([
  [0n, '0'],
  [1n, '0.0000001'],
  [105_000_000n, '10.5'],
  [100_000_000_000n, '10,000'],
])('formats %s as %s', (units, text) => {
  expect(formatAmount(units)).toBe(text);
});
