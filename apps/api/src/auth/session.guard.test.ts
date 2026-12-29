import type { Request } from 'express';
import { expect, test } from 'vitest';
import { readToken, SESSION_COOKIE } from './session.guard.js';

const request = (authorization?: string, cookie?: string) =>
  ({
    headers: { authorization },
    cookies: cookie ? { [SESSION_COOKIE]: cookie } : {},
  }) as unknown as Request;

test('reads the session from the cookie', () => {
  expect(readToken(request(undefined, 'mine'))).toBe('mine');
});

test('a token in the header wins over the cookie', () => {
  expect(readToken(request('Bearer player', 'mine'))).toBe('player');
});

test('finds no session without either of them', () => {
  expect(readToken(request())).toBeUndefined();
  expect(readToken(request('Basic abc'))).toBeUndefined();
});
