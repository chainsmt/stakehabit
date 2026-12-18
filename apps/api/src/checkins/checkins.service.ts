import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { SessionUser } from '../auth/auth.service.js';
import { Database } from '../database.js';
import { openDay } from './days.js';

@Injectable()
export class CheckinsService {
  constructor(@Inject(Database) private readonly db: Database) {}

  /** Creates or updates the check-in of the day that is open right now. */
  async saveToday(
    user: SessionUser,
    challengeId: string,
    input: { value: number; note: string },
  ): Promise<void> {
    const challenge = await this.db.challenge.findUnique({
      where: { id: challengeId },
      include: { participants: true },
    });
    if (!challenge) throw new NotFoundException('Challenge not found');
    if (!challenge.participants.some((p) => p.userId === user.id)) {
      throw new ForbiddenException('You are not part of this challenge');
    }
    const dayIndex =
      challenge.status === 'active' ? openDay(challenge, new Date()) : null;
    if (dayIndex === null) {
      throw new ConflictException('There is no open day to check in for');
    }

    const data = { measuredValue: input.value, note: input.note };
    const key = { challengeId, userId: user.id, dayIndex };
    await this.db.checkin.upsert({
      where: {
        challengeId_userId_dayIndex: key,
        // Never touches a day that was already closed.
        proofHash: null,
      },
      create: { ...key, ...data },
      update: data,
    });
  }
}
