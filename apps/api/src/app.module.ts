import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthController } from './auth/auth.controller.js';
import { AuthService } from './auth/auth.service.js';
import { ChallengesController } from './challenges/challenges.controller.js';
import { ChallengesService } from './challenges/challenges.service.js';
import { CheckinsController } from './checkins/checkins.controller.js';
import { CheckinsService } from './checkins/checkins.service.js';
import { CONFIG, loadConfig } from './config.js';
import { Database } from './database.js';
import { FeedbackController } from './feedback/feedback.controller.js';
import { EventIndexer } from './history/event-indexer.js';
import { HealthController } from './health.controller.js';
import { HistoryController } from './history/history.controller.js';
import { JobsController } from './jobs/jobs.controller.js';
import { JobsService } from './jobs/jobs.service.js';
import { NotificationsController } from './notifications/notifications.controller.js';
import { NotificationsService } from './notifications/notifications.service.js';
import { PasskeysController } from './passkeys/passkeys.controller.js';
import { PasskeysService } from './passkeys/passkeys.service.js';
import { PracticeController } from './practice/practice.controller.js';
import { PracticeService } from './practice/practice.service.js';
import { RateLimitGuard } from './rate-limit.js';
import { RelayController } from './relay/relay.controller.js';
import { ShowcaseController } from './showcase/showcase.controller.js';
import { StellarService } from './stellar/stellar.service.js';
import { SurveyController } from './survey/survey.controller.js';
import { SurveyService } from './survey/survey.service.js';
import { UsersController } from './users/users.controller.js';
import { UsersService } from './users/users.service.js';
import { VerificationJob } from './verification/verification.job.js';

@Module({
  controllers: [
    RelayController,
    AuthController,
    ChallengesController,
    CheckinsController,
    FeedbackController,
    HealthController,
    HistoryController,
    JobsController,
    NotificationsController,
    PasskeysController,
    PracticeController,
    ShowcaseController,
    SurveyController,
    UsersController,
  ],
  providers: [
    { provide: CONFIG, useFactory: loadConfig },
    { provide: APP_GUARD, useClass: RateLimitGuard },
    Database,
    StellarService,
    AuthService,
    ChallengesService,
    CheckinsService,
    VerificationJob,
    EventIndexer,
    JobsService,
    NotificationsService,
    PasskeysService,
    PracticeService,
    SurveyService,
    UsersService,
  ],
})
export class AppModule {}
