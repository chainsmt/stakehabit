import { expect, test } from 'vitest';
import { formatAmount, parseAmount } from './amount';

test.each([
  [0n, '0'],
  [1n, '0.0000001'],
  [105_000_000n, '10.5'],
  [100_000_000_000n, '10,000'],
])('formats %s as %s', (units, text) => {
  expect(formatAmount(units)).toBe(text);
});

test.each([
  ['10', 100_000_000n],
  [' 0.0000001 ', 1n],
  ['10.5', 105_000_000n],
  ['', null],
  ['-1', null],
  ['1,5', null],
  ['1.00000001', null],
])('parses "%s"', (text, units) => {
  expect(parseAmount(text)).toBe(units);
});
