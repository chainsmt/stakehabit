import {
  Controller,
  Get,
  Headers,
  HttpCode,
  Inject,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import { CONFIG, type Config } from '../config.js';
import { RateLimit } from '../rate-limit.js';
import { JobsService } from './jobs.service.js';

@Controller('jobs')
@RateLimit(Infinity)
export class JobsController {
  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(JobsService) private readonly jobs: JobsService,
  ) {}

  /** A GET with a bearer token, because that is what Vercel Cron sends. */
  @Get('run')
  @HttpCode(204)
  async run(@Headers('authorization') authorization = ''): Promise<void> {
    const { cronSecret } = this.config;
    if (!cronSecret || !isEqual(authorization, `Bearer ${cronSecret}`)) {
      throw new UnauthorizedException();
    }
    await this.jobs.run();
  }
}

function isEqual(a: string, b: string): boolean {
  const hash = (text: string) => createHash('sha256').update(text).digest();
  return timingSafeEqual(hash(a), hash(b));
}
