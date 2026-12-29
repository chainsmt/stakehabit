import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { formatAmount, parseAmount, toDecimal } from './amount';
import type { Terms } from './api';
import { describeGoal, formatDuration } from './describe';
import { setLanguage } from './language';

beforeEach(() => {
  vi.stubGlobal('localStorage', { setItem: vi.fn() });
  vi.stubGlobal('document', { documentElement: {} });
  setLanguage('tr');
});
afterEach(() => {
  setLanguage('en');
  vi.unstubAllGlobals();
});

test('writes amounts, goals, and durations in Turkish', () => {
  expect(formatAmount(12_345_000_000n)).toBe('1.234,5');
  expect(formatDuration(2 * 86_400_000 + 3 * 3_600_000)).toBe('2 gün 3 saat');
  expect(
    describeGoal({ dailyTarget: 1500, targetUnit: 'adım', durationDays: 7 } as Terms),
  ).toBe('Günde 1.500 adım, 7 gün');
});

test('reads a decimal comma, and fills form fields with a point', () => {
  expect(parseAmount('10,5')).toBe(105_000_000n);
  expect(toDecimal(105_000_000n)).toBe('10.5');
});
