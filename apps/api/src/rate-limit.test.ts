import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { afterEach, expect, test, vi } from 'vitest';
import { RateLimit, RateLimitGuard } from './rate-limit.js';

class Example {
  limited() {}
  other() {}
}
RateLimit(2)(Example.prototype.limited);

const request = (ip: string, method: 'limited' | 'other' = 'limited') =>
  ({
    getHandler: () => Example.prototype[method],
    getClass: () => Example,
    switchToHttp: () => ({ getRequest: () => ({ ip }) }),
  }) as unknown as ExecutionContext;

afterEach(() => vi.useRealTimers());

test('limits each client and route separately, per minute', () => {
  vi.useFakeTimers();
  const guard = new RateLimitGuard(new Reflector());
  guard.canActivate(request('a'));
  guard.canActivate(request('a'));
  expect(() => guard.canActivate(request('a'))).toThrow('Too many requests');
  expect(guard.canActivate(request('b'))).toBe(true);
  expect(guard.canActivate(request('a', 'other'))).toBe(true);

  vi.advanceTimersByTime(60_000);
  expect(guard.canActivate(request('a'))).toBe(true);
});
