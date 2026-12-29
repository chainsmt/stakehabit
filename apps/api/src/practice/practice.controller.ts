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
import { RateLimit } from '../rate-limit.js';
import { ZodPipe } from '../zod-pipe.js';
import { PracticeService } from './practice.service.js';

const hex32 = z.string().regex(/^[0-9a-f]{64}$/);
const startSchema = z.object({ inviteHash: hex32 });
const opponentSchema = z.object({ inviteSecret: hex32 });

/** A short challenge against our own account, to try everything alone. */
@Controller('practice')
@UseGuards(SessionGuard)
export class PracticeController {
  constructor(
    @Inject(PracticeService) private readonly practice: PracticeService,
  ) {}

  @Get()
  get() {
    return { available: this.practice.available };
  }

  @Post()
  @RateLimit(30)
  start(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(startSchema)) body: z.output<typeof startSchema>,
  ) {
    return this.practice.start(user, body.inviteHash);
  }

  @Post(':id/opponent')
  @HttpCode(204)
  @RateLimit(60)
  async join(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(opponentSchema)) body: z.output<typeof opponentSchema>,
  ): Promise<void> {
    await this.practice.join(user, id, body.inviteSecret);
  }
}
