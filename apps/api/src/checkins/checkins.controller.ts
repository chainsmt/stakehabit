import {
  Body,
  Controller,
  HttpCode,
  Inject,
  Param,
  ParseUUIDPipe,
  Put,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import type { SessionUser } from '../auth/auth.service.js';
import { CurrentUser, SessionGuard } from '../auth/session.guard.js';
import { ZodPipe } from '../zod-pipe.js';
import { CheckinsService } from './checkins.service.js';

const checkinSchema = z.object({
  value: z.number().int().min(0).max(1_000_000_000),
  note: z.string().trim().max(200).default(''),
  /** The day that the player signed on Stellar, and the salt of its hash. */
  signed: z
    .object({
      day: z.number().int().min(0).max(29),
      salt: z.string().regex(/^[0-9a-f]{64}$/),
    })
    .optional(),
});

@Controller('challenges/:id/checkins')
export class CheckinsController {
  constructor(
    @Inject(CheckinsService) private readonly checkins: CheckinsService,
  ) {}

  @Put('today')
  @HttpCode(204)
  @UseGuards(SessionGuard)
  save(
    @CurrentUser() user: SessionUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodPipe(checkinSchema)) body: z.output<typeof checkinSchema>,
  ) {
    return this.checkins.save(user, id, body);
  }
}
