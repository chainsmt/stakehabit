import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth/auth.controller.js';
import { AuthService } from './auth/auth.service.js';
import { ChallengesController } from './challenges/challenges.controller.js';
import { ChallengesService } from './challenges/challenges.service.js';
import { CheckinsController } from './checkins/checkins.controller.js';
import { CheckinsService } from './checkins/checkins.service.js';
import { CONFIG, loadConfig } from './config.js';
import { Database } from './database.js';
import { EventIndexer } from './history/event-indexer.js';
import { HistoryController } from './history/history.controller.js';
import { JobsController } from './jobs/jobs.controller.js';
import { JobsService } from './jobs/jobs.service.js';
import { RelayController } from './relay/relay.controller.js';
import { StellarService } from './stellar/stellar.service.js';
import { VerificationJob } from './verification/verification.job.js';

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }])],
  controllers: [
    RelayController,
    AuthController,
    ChallengesController,
    CheckinsController,
    HistoryController,
    JobsController,
  ],
  providers: [
    { provide: CONFIG, useFactory: loadConfig },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    Database,
    StellarService,
    AuthService,
    ChallengesService,
    CheckinsService,
    VerificationJob,
    EventIndexer,
    JobsService,
  ],
})
export class AppModule {}
