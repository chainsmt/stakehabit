import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import type { SessionUser } from '../auth/auth.service.js';
import { CurrentUser, SessionGuard } from '../auth/session.guard.js';
import { ZodPipe } from '../zod-pipe.js';
import { ChallengesService } from './challenges.service.js';
import { createSchema, type CreateInput } from './terms.js';

const confirmSchema = z.object({ txHash: z.string().regex(/^[0-9a-f]{64}$/) });

@Controller()
export class ChallengesController {
  constructor(
    @Inject(ChallengesService) private readonly challenges: ChallengesService,
  ) {}

  @Post('challenges')
  @UseGuards(SessionGuard)
  create(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(createSchema)) input: CreateInput,
  ) {
    return this.challenges.createDraft(user, input);
  }

  @Post('challenges/:id/confirm')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  confirm(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(confirmSchema)) body: z.output<typeof confirmSchema>,
  ) {
    return this.challenges.confirmCreated(user, id, body.txHash);
  }

  @Get('challenges')
  @UseGuards(SessionGuard)
  list(@CurrentUser() user: SessionUser) {
    return this.challenges.list(user);
  }

  @Get('challenges/:id')
  @UseGuards(SessionGuard)
  get(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.challenges.get(user, id);
  }

  @Get('invites/:id')
  invite(@Param('id', ParseUUIDPipe) id: string) {
    return this.challenges.getInvite(id);
  }
}
