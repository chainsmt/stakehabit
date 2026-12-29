import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { AuthenticationResponseJSON } from '@simplewebauthn/server';
import { StrKey } from '@stellar/stellar-sdk';
import type { CookieOptions, Request, Response } from 'express';
import { z } from 'zod';
import { CONFIG, type Config } from '../config.js';
import { ZodPipe } from '../zod-pipe.js';
import {
  AuthService,
  nameSchema,
  SESSION_TTL_MS,
  type SessionUser,
} from './auth.service.js';
import { CurrentUser, SESSION_COOKIE, SessionGuard } from './session.guard.js';

export const verifySchema = z.object({
  address: z
    .string()
    .refine((value) => StrKey.isValidContract(value))
    .optional(),
  nonce: z.string().max(100),
  name: nameSchema.optional(),
  // Checked in detail by the WebAuthn library.
  response: z.custom<AuthenticationResponseJSON>(
    (value) => typeof (value as { id?: unknown } | null)?.id === 'string',
  ),
});

@Controller('auth')
export class AuthController {
  private readonly cookie: CookieOptions;

  constructor(
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(CONFIG) config: Config,
  ) {
    this.cookie = {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.webOrigin.startsWith('https:'),
      path: '/',
    };
  }

  @Post('challenge')
  @HttpCode(200)
  async challenge() {
    return { nonce: await this.auth.createNonce() };
  }

  @Post('verify')
  @HttpCode(200)
  async verify(
    @Body(new ZodPipe(verifySchema)) body: z.output<typeof verifySchema>,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { token, user } = await this.auth.signIn(body);
    response.cookie(SESSION_COOKIE, token, {
      ...this.cookie,
      maxAge: SESSION_TTL_MS,
    });
    return user;
  }

  @Post('logout')
  @HttpCode(204)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const token: unknown = request.cookies[SESSION_COOKIE];
    if (typeof token === 'string') await this.auth.signOut(token);
    response.clearCookie(SESSION_COOKIE, this.cookie);
  }

  @Get('me')
  @UseGuards(SessionGuard)
  me(@CurrentUser() user: SessionUser) {
    return user;
  }
}
