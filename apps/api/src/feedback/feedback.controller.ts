import { Body, Controller, HttpCode, Inject, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { AuthService } from '../auth/auth.service.js';
import { readToken } from '../auth/session.guard.js';
import { Database } from '../database.js';
import { RateLimit } from '../rate-limit.js';
import { ZodPipe } from '../zod-pipe.js';
import { feedbackSchema, type FeedbackInput } from './feedback.js';

@Controller('feedback')
export class FeedbackController {
  constructor(
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(Database) private readonly db: Database,
  ) {}

  /** Open to everybody: people who could not open a wallet have the most to say. */
  @Post()
  @HttpCode(204)
  @RateLimit(30)
  async send(
    @Req() request: Request,
    @Body(new ZodPipe(feedbackSchema)) input: FeedbackInput,
  ): Promise<void> {
    const token = readToken(request);
    const user = token ? await this.auth.getUser(token) : null;
    await this.db.feedback.create({
      data: { ...input, userId: user?.id ?? null },
    });
  }
}
