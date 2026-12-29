import { expect, test } from 'vitest';
import { feedbackSchema } from './feedback.js';

test('keeps a name only with the permission to quote', () => {
  const message = ' The timer confused me. ';
  expect(
    feedbackSchema.parse({ message, mayQuote: false, name: 'Ada' }),
  ).toEqual({ message: 'The timer confused me.', mayQuote: false, name: '' });
  expect(
    feedbackSchema.parse({ message, mayQuote: true, name: 'Ada' }).name,
  ).toBe('Ada');
  expect(feedbackSchema.safeParse({ message, mayQuote: true }).success).toBe(false);
});

test('refuses empty messages', () => {
  expect(feedbackSchema.safeParse({ message: '  ', mayQuote: false }).success).toBe(false);
});
