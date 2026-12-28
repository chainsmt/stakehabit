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

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const token: unknown = request.cookies[SESSION_COOKIE];
    const user =
      typeof token === 'string' ? await this.auth.getUser(token) : null;
    if (!user) throw new UnauthorizedException('Sign in first');
    request.user = user;
    return true;
  }
}

/** Identifies the session that a request belongs to. */
export const SessionToken = createParamDecorator(
  (_: unknown, context: ExecutionContext): string =>
    context.switchToHttp().getRequest<AuthedRequest>().cookies[SESSION_COOKIE],
);

export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthedRequest>().user,
);
