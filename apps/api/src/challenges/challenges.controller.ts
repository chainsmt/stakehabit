import {
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import type { SessionUser } from '../auth/auth.service.js';
import { CurrentUser, SessionGuard } from '../auth/session.guard.js';
import { ZodPipe } from '../zod-pipe.js';
import { ChallengesService } from './challenges.service.js';
import { createSchema, type CreateInput } from './terms.js';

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

  @Get('challenges/:id/transactions')
  @UseGuards(SessionGuard)
  transactions(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.challenges.getTransactions(user, id);
  }

  @Get('invites/:id')
  invite(@Param('id', ParseUUIDPipe) id: string) {
    return this.challenges.getInvite(id);
  }
}
