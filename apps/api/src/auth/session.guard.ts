import {
  createParamDecorator,
  Inject,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService, type SessionUser } from './auth.service.js';

export const SESSION_COOKIE = 'stakehabit_session';
type AuthedRequest = Request & { user?: SessionUser };

/**
 * People have their session in a cookie. The two players of the showcase live
 * in one browser, so each of them sends a token instead.
 */
export function readToken(request: Request): string | undefined {
  const bearer = /^Bearer (.+)$/.exec(request.headers.authorization ?? '')?.[1];
  const cookie: unknown = request.cookies[SESSION_COOKIE];
  return bearer ?? (typeof cookie === 'string' ? cookie : undefined);
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const token = readToken(request);
    const user = token ? await this.auth.getUser(token) : null;
    if (!user) throw new UnauthorizedException('Sign in first');
    request.user = user;
    return true;
  }
}

/** Identifies the session that a request belongs to. */
export const SessionToken = createParamDecorator(
  (_: unknown, context: ExecutionContext): string =>
    readToken(context.switchToHttp().getRequest<AuthedRequest>()) ?? '',
);

export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthedRequest>().user,
);
