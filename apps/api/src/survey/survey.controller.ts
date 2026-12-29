import {
  Body,
  Controller,
  Get,
  Inject,
  Put,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import type { SessionUser } from '../auth/auth.service.js';
import { CurrentUser, SessionGuard } from '../auth/session.guard.js';
import { RateLimit } from '../rate-limit.js';
import { ZodPipe } from '../zod-pipe.js';
import { CHOICES } from './results.js';
import { SurveyService } from './survey.service.js';

const answerSchema = z.object({ choice: z.enum(CHOICES) });

@Controller('survey')
export class SurveyController {
  constructor(@Inject(SurveyService) private readonly survey: SurveyService) {}

  /** Public, so that everybody can check what we say about it. */
  @Get()
  results() {
    return this.survey.getResults();
  }

  @Get('answer')
  @UseGuards(SessionGuard)
  mine(@CurrentUser() user: SessionUser) {
    return this.survey.getAnswer(user);
  }

  @Put('answer')
  @RateLimit(60)
  @UseGuards(SessionGuard)
  answer(
    @CurrentUser() user: SessionUser,
    @Body(new ZodPipe(answerSchema)) body: z.output<typeof answerSchema>,
  ) {
    return this.survey.answer(user, body.choice);
  }
}
