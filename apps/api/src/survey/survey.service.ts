import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { SessionUser } from '../auth/auth.service.js';
import { CONFIG, practiceContractIds, type Config } from '../config.js';
import { Database } from '../database.js';
import { countChoices, type Choice, type Results } from './results.js';

/**
 * Tests the idea behind the product: do more people start a duel than a
 * deposit of their own?
 */
@Injectable()
export class SurveyService {
  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Database) private readonly db: Database,
  ) {}

  async getResults(): Promise<Results> {
    const groups = await this.db.surveyAnswer.groupBy({
      by: ['choice'],
      _count: true,
    });
    return countChoices(
      groups.map(({ choice, _count }) => ({ choice, count: _count })),
    );
  }

  async getAnswer(user: SessionUser): Promise<{ choice: Choice | null }> {
    const row = await this.db.surveyAnswer.findUnique({
      where: { userId: user.id },
    });
    return { choice: row?.choice ?? null };
  }

  /** Only for people who finished a practice round, so they know the game. */
  async answer(user: SessionUser, choice: Choice): Promise<Results> {
    const played = await this.db.challenge.count({
      where: {
        status: 'settled',
        contractAddress: { in: practiceContractIds(this.config) },
        participants: { some: { userId: user.id } },
      },
    });
    if (played === 0) {
      throw new ConflictException('Finish a practice round first');
    }
    await this.db.surveyAnswer.upsert({
      where: { userId: user.id },
      create: { userId: user.id, choice },
      update: { choice },
    });
    return this.getResults();
  }
}
