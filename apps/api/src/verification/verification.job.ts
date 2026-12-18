import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import {
  ChallengesService,
  withParticipants,
  type ChallengeRow,
} from '../challenges/challenges.service.js';
import { closedDays } from '../checkins/days.js';
import { CONFIG, type Config } from '../config.js';
import { Database } from '../database.js';
import {
  ContractRejected,
  StellarService,
} from '../stellar/stellar.service.js';

const INTERVAL_MS = 10_000;
/** Lets a check-in that arrived in the last moment finish saving. */
const CLOSE_DELAY_MS = 5_000;

/**
 * Submits the results of closed days, settles finished challenges, and
 * refunds expired invitations. Every step is safe to repeat, so failures are
 * retried on the next run. Run it in one API instance only: all transactions
 * use the verifier account and need consecutive sequence numbers.
 */
@Injectable()
export class VerificationJob
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(VerificationJob.name);
  private timer?: NodeJS.Timeout;
  private stopped = false;

  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Database) private readonly db: Database,
    @Inject(StellarService) private readonly stellar: StellarService,
    @Inject(ChallengesService) private readonly challenges: ChallengesService,
  ) {}

  onApplicationBootstrap() {
    void this.loop();
  }

  onApplicationShutdown() {
    this.stopped = true;
    clearTimeout(this.timer);
  }

  private async loop(): Promise<void> {
    try {
      await this.run();
    } catch (error) {
      this.logger.error(`Run failed: ${String(error)}`);
    }
    if (!this.stopped) {
      this.timer = setTimeout(() => void this.loop(), INTERVAL_MS);
    }
  }

  private async run(): Promise<void> {
    const rows = await this.db.challenge.findMany({
      where: {
        contractAddress: this.config.stakehabitContractId,
        status: { in: ['open', 'active'] },
      },
      include: withParticipants,
      orderBy: { endAt: { sort: 'asc', nulls: 'last' } },
    });
    for (const row of rows) {
      if (this.stopped) return;
      try {
        await this.process(await this.challenges.sync(row));
      } catch (error) {
        const reason = `${row.id}: ${String(error)}`;
        // Expected while the ledger clock is slightly behind.
        if (error instanceof ContractRejected) this.logger.debug(reason);
        else this.logger.warn(reason);
      }
    }
  }

  private async process(row: ChallengeRow): Promise<void> {
    const now = new Date();
    if (row.status === 'open' && row.joinDeadline && row.joinDeadline <= now) {
      await this.stellar.refundExpired(row.inviteHash);
      await this.challenges.sync(row);
    }
    if (row.status !== 'active') return;

    const closed = closedDays(row, new Date(now.getTime() - CLOSE_DELAY_MS));
    try {
      for (let day = 0; day < closed; day++) {
        for (const participant of row.participants) {
          await this.submit(row, participant, day);
        }
      }
    } finally {
      // Also reached when late results are refused after the grace period.
      if (row.endAt && row.endAt <= now) {
        await this.stellar.finalize(row.inviteHash);
        await this.challenges.sync(row);
        this.logger.log(`Settled ${row.id}`);
      }
    }
  }

  private async submit(
    row: ChallengeRow,
    participant: ChallengeRow['participants'][number],
    day: number,
  ): Promise<void> {
    const { userId } = participant;
    const saved = row.checkins.find(
      (c) => c.userId === userId && c.dayIndex === day,
    );
    if (saved?.submittedAt) return;
    const address = participant.user.wallet?.contractAddress;
    if (!address) throw new Error(`No wallet for participant ${userId}`);

    const checkin = await this.close(row, userId, address, day);
    let resultTxHash: string | null = null;
    // An earlier run may have stopped between submitting and saving.
    if (!(await this.stellar.hasResult(row.inviteHash, address, day))) {
      resultTxHash = await this.stellar.submitResult({
        inviteHash: row.inviteHash,
        participant: address,
        day,
        success: checkin.success,
        proofHash: checkin.proofHash,
      });
    }
    await this.db.checkin.update({
      where: { id: checkin.id },
      data: { submittedAt: new Date(), resultTxHash },
    });
  }

  /** Makes the day's record final and decides whether the target was met. */
  private async close(
    row: ChallengeRow,
    userId: string,
    address: string,
    dayIndex: number,
  ) {
    const key = { challengeId: row.id, userId, dayIndex };
    const checkin = await this.db.checkin.upsert({
      where: { challengeId_userId_dayIndex: key },
      create: key,
      update: {},
    });
    if (checkin.proofHash !== null && checkin.success !== null) {
      const { id, success, proofHash } = checkin;
      return { id, success, proofHash };
    }
    const value = checkin.measuredValue;
    const success = value !== null && value >= row.dailyTarget;
    const proofSalt = randomBytes(32).toString('hex');
    const proofHash = createHash('sha256')
      .update(
        JSON.stringify([row.inviteHash, address, dayIndex, value, proofSalt]),
      )
      .digest('hex');
    await this.db.checkin.update({
      where: { id: checkin.id },
      data: { success, proofSalt, proofHash },
    });
    return { id: checkin.id, success, proofHash };
  }
}
