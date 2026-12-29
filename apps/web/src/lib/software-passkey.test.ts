import { expect, test } from 'vitest';
import { toDer } from './software-passkey';

const number = (...end: number[]) => [
  ...new Array<number>(32 - end.length).fill(0),
  ...end,
];

test('encodes both halves of a signature as short positive integers', () => {
  const signature = Uint8Array.from([...number(0x7f, 1), ...number(0x80)]);
  expect([...toDer(signature)]).toEqual([
    0x30, 8, 0x02, 2, 0x7f, 1, 0x02, 2, 0, 0x80,
  ]);
});

test('keeps full-length halves', () => {
  const half = new Array<number>(32).fill(0xff);
  const der = toDer(Uint8Array.from([...half, ...half]));
  expect(der.length).toBe(2 + 2 * (2 + 33));
  expect(der[1]).toBe(der.length - 2);
});
