import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  SetMetadata,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';

const WINDOW_MS = 60_000;
const DEFAULT_LIMIT = 900;
const RATE_LIMIT = 'rateLimit';

/**
 * Requests per minute that one address may send to a route. A school or a mobile
 * network can put many people behind one address, so there is room for a class.
 */
export const RateLimit = (limit: number) => SetMetadata(RATE_LIMIT, limit);

/**
 * Counts requests per client and route in memory, so every API instance
 * counts separately. Not @nestjs/throttler, because it is CommonJS and cannot
 * load the ESM-only Nest 12 in Vercel's Node.js runtime.
 */
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly counts = new Map<string, number>();
  private windowEndsAt = 0;

  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const handler = context.getHandler();
    const controller = context.getClass();
    const limit =
      this.reflector.getAllAndOverride<number | undefined>(RATE_LIMIT, [
        handler,
        controller,
      ]) ?? DEFAULT_LIMIT;

    const now = Date.now();
    if (now >= this.windowEndsAt) {
      this.counts.clear();
      this.windowEndsAt = now + WINDOW_MS;
    }
    const { ip } = context.switchToHttp().getRequest<Request>();
    const key = `${ip} ${controller.name}.${handler.name}`;
    const count = (this.counts.get(key) ?? 0) + 1;
    this.counts.set(key, count);
    if (count > limit) {
      throw new HttpException(
        'Too many requests. Try again in a minute.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }
}
