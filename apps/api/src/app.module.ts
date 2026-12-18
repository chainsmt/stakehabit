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
  ],
})
export class AppModule {}
