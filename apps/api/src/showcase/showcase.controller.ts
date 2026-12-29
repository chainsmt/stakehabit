import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  NotFoundException,
  Post,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { verifySchema } from '../auth/auth.controller.js';
import { AuthService, type SessionUser } from '../auth/auth.service.js';
import { CurrentUser, SessionGuard } from '../auth/session.guard.js';
import { ChallengesService } from '../challenges/challenges.service.js';
import { createSchema } from '../challenges/terms.js';
import { CONFIG, type Config } from '../config.js';
import { RateLimit } from '../rate-limit.js';
import { ZodPipe } from '../zod-pipe.js';

const startSchema = z.object({
  inviteHash: z.string().regex(/^[0-9a-f]{64}$/),
});

const TERMS = {
  title: 'Showcase',
  description: 'Two scripted players. Each day lasts 20 seconds.',
  category: 'reading',
  dailyTarget: 20,
  targetUnit: 'pages',
  durationDays: 3,
  token: 'XLM' as const,
  stakeAmount: '100000000',
  timezone: 'UTC',
  utcOffsetSeconds: 0,
};

/**
 * A challenge that plays itself in the visitor's browser. Only the start is
 * special. Everything after it uses the same routes as any other challenge.
 */
@Controller('showcase')
export class ShowcaseController {
  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(ChallengesService) private readonly challenges: ChallengesService,
  ) {}

  @Get()
  get() {
    return { available: this.config.showcaseContractId !== null };
  }

  /** Like /auth/verify, but leaves the visitor's own cookie alone. */
  @Post('sessions')
  @HttpCode(200)
  @RateLimit(20)
  signIn(@Body(new ZodPipe(verifySchema)) body: z.output<typeof verifySchema>) {
    return this.auth.signIn(body);
  }

  @Post()
  @UseGuards(SessionGuard)
  @RateLimit(10)
  async start(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(startSchema)) body: z.output<typeof startSchema>,
  ) {
    const { showcaseContractId } = this.config;
    if (!showcaseContractId) {
      throw new NotFoundException('The demo is not available');
    }
    const input = createSchema.parse({ ...TERMS, ...body });
    const draft = await this.challenges.createDraft(
      user,
      input,
      showcaseContractId,
    );
    // The players check in by the server's clock, not by the visitor's.
    return { draft, input, now: new Date() };
  }
}
