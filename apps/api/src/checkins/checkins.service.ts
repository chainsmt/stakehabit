import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { setTimeout as sleep } from 'node:timers/promises';
import type { SessionUser } from '../auth/auth.service.js';
import { CONFIG, isLegacy, type Config } from '../config.js';
import { Database } from '../database.js';
import { StellarService, type OnChainRef } from '../stellar/stellar.service.js';
import { openDay } from './days.js';
import { hashNumber } from './proof.js';

/** A node can be a few seconds behind the one that took the transaction. */
const READ_DELAYS_MS = [0, 1_000, 2_000, 3_000];

export interface CheckinInput {
  value: number;
  note: string;
  signed?: { day: number; salt: string } | undefined;
}

@Injectable()
export class CheckinsService {
  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Database) private readonly db: Database,
    @Inject(StellarService) private readonly stellar: StellarService,
  ) {}

  /** Creates or updates the check-in of a day. */
  async save(
    user: SessionUser,
    challengeId: string,
    input: CheckinInput,
  ): Promise<void> {
    const challenge = await this.db.challenge.findUnique({
      where: { id: challengeId },
      include: { participants: true },
    });
    if (!challenge) throw new NotFoundException('Challenge not found');
    if (!challenge.participants.some((p) => p.userId === user.id)) {
      throw new ForbiddenException('You are not part of this challenge');
    }
    const data = { measuredValue: input.value, note: input.note };
    const own = { challengeId, userId: user.id };

    if (!isLegacy(this.config, challenge.contractAddress)) {
      // The signature on Stellar decides, so the time does not matter here:
      // the referee accepted it while the day was open.
      const { signed } = input;
      if (!signed || !(await this.isSigned(challenge, user.address, input))) {
        throw new ConflictException('This number is not signed on Stellar');
      }
      const key = { ...own, dayIndex: signed.day };
      const row = { ...data, proofSalt: signed.salt };
      await this.db.checkin.upsert({
        where: { challengeId_userId_dayIndex: key },
        create: { ...key, ...row },
        update: row,
      });
      return;
    }

    const dayIndex =
      challenge.status === 'active' ? openDay(challenge, new Date()) : null;
    if (dayIndex === null) {
      throw new ConflictException('There is no open day to check in for');
    }
    const key = { ...own, dayIndex };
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

  /** Whether the player's last check-in on Stellar is for this number. */
  private async isSigned(
    challenge: OnChainRef & { dailyTarget: number },
    address: string,
    { value, signed }: CheckinInput,
  ): Promise<boolean> {
    if (!signed) return false;
    const { inviteHash, dailyTarget } = challenge;
    const { day, salt } = signed;
    const expected = hashNumber({ inviteHash, address, day }, value, salt);
    for (const delay of READ_DELAYS_MS) {
      await sleep(delay);
      const found = await this.stellar.getCheckIn(challenge, address, day);
      if (found?.proofHash === expected) {
        return found.success === value >= dailyTarget;
      }
    }
    return false;
  }
}
