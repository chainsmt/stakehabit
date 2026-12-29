import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { SessionUser } from '../auth/auth.service.js';
import { ChallengesService } from '../challenges/challenges.service.js';
import { Database } from '../database.js';

@Injectable()
export class UsersService {
  constructor(
    @Inject(Database) private readonly db: Database,
    @Inject(ChallengesService) private readonly challenges: ChallengesService,
  ) {}

  async rename(user: SessionUser, name: string): Promise<SessionUser> {
    await this.db.user.update({ where: { id: user.id }, data: { name } });
    return { ...user, name };
  }

  /**
   * Erases everything that describes the person. Finished challenges stay
   * without a name, because they also belong to the other participant.
   */
  async close(user: SessionUser): Promise<void> {
    const userId = user.id;
    // A stake may have reached the contract without the API knowing yet.
    const challenges = await this.challenges.list(user);
    if (challenges.some((c) => c.status === 'open' || c.status === 'active')) {
      throw new ConflictException(
        'Cancel your open challenges and finish the active ones first.',
      );
    }
    const drafts = {
      status: 'draft',
      participants: { some: { userId } },
    } as const;
    await this.db.$transaction([
      this.db.notification.deleteMany({ where: { challenge: drafts } }),
      this.db.participant.deleteMany({ where: { challenge: drafts } }),
      this.db.challenge.deleteMany({
        where: { status: 'draft', participants: { none: {} } },
      }),
      // Without the salt, the proof hash on Stellar reveals nothing.
      this.db.checkin.updateMany({
        where: { userId },
        data: { measuredValue: null, note: '', proofSalt: null },
      }),
      this.db.session.deleteMany({ where: { userId } }),
      this.db.pushSubscription.deleteMany({ where: { userId } }),
      this.db.notification.deleteMany({ where: { userId } }),
      this.db.surveyAnswer.deleteMany({ where: { userId } }),
      this.db.feedback.deleteMany({ where: { userId } }),
      this.db.wallet.deleteMany({ where: { userId } }),
      this.db.user.update({
        where: { id: userId },
        data: { name: 'Closed account' },
      }),
    ]);
  }
}
