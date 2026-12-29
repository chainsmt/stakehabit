import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  ChallengesService,
  withParticipants,
  type ChallengeRow,
} from '../challenges/challenges.service.js';
import { closedDays } from '../checkins/days.js';
import { hashNumber, newSalt } from '../checkins/proof.js';
import { CONFIG, contractIds, isLegacy, type Config } from '../config.js';
import { Database } from '../database.js';
import { PracticeService } from '../practice/practice.service.js';
import {
  ContractRejected,
  StellarService,
} from '../stellar/stellar.service.js';

/** The ledger clock is a little behind ours. */
const CLOSE_DELAY_MS = 5_000;
/** Challenges handled at the same time, so one round does not delay another. */
const PARALLEL = 8;

/**
 * Closes finished days, settles finished challenges, and refunds expired
 * invitations. Anyone could do the same, because the results are the ones that
 * the players signed. Every step is safe to repeat, so failures are retried on
 * the next run. Runs must not overlap: payouts use one account and need
 * consecutive sequence numbers.
 */
@Injectable()
export class VerificationJob {
  private readonly logger = new Logger(VerificationJob.name);

  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Database) private readonly db: Database,
    @Inject(StellarService) private readonly stellar: StellarService,
    @Inject(ChallengesService) private readonly challenges: ChallengesService,
    @Inject(PracticeService) private readonly practice: PracticeService,
  ) {}

  async run(signal: AbortSignal): Promise<void> {
    const rows = await this.db.challenge.findMany({
      where: {
        contractAddress: { in: contractIds(this.config) },
        status: { in: ['open', 'active'] },
      },
      include: withParticipants,
      orderBy: { endAt: { sort: 'asc', nulls: 'last' } },
    });
    const waiting = rows.values();
    const work = async () => {
      // All workers take from the same iterator.
      for (const row of waiting) {
        if (signal.aborted) return;
        await this.attempt(row, signal);
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, work));
  }

  private async attempt(row: ChallengeRow, signal: AbortSignal): Promise<void> {
    try {
      await this.process(await this.challenges.sync(row), signal);
    } catch (error) {
      const reason = `${row.id}: ${String(error)}`;
      // Expected while the ledger clock is slightly behind.
      if (error instanceof ContractRejected) this.logger.debug(reason);
      else this.logger.warn(reason);
    }
  }

  private async process(
    row: ChallengeRow,
    signal: AbortSignal,
  ): Promise<void> {
    const now = new Date();
    if (row.status === 'open' && row.joinDeadline && row.joinDeadline <= now) {
      await this.stellar.refundExpired(row);
      await this.challenges.sync(row);
    }
    if (row.status !== 'active') return;

    const closed = closedDays(row, new Date(now.getTime() - CLOSE_DELAY_MS));
    try {
      for (let day = 0; day < closed; day++) {
        if (signal.aborted) return;
        if (isLegacy(this.config, row.contractAddress)) {
          for (const participant of row.participants) {
            await this.submit(row, participant, day);
          }
        } else {
          await this.closeDay(row, day);
        }
      }
      await this.practice.checkIn(row, now);
    } finally {
      // Also reached when late results are refused after the grace period.
      if (!signal.aborted && row.endAt && row.endAt <= now) {
        await this.stellar.finalize(row);
        await this.challenges.sync(row);
        this.logger.log(`Settled ${row.id}`);
      }
    }
  }

  /** Lets the referee record a day, and copies what it recorded. */
  private async closeDay(row: ChallengeRow, day: number): Promise<void> {
    const saved = (userId: string) =>
      row.checkins.find((c) => c.userId === userId && c.dayIndex === day);
    if (row.participants.every((p) => saved(p.userId)?.submittedAt)) return;
    const players = row.participants.map((participant) => ({
      userId: participant.userId,
      address: getAddress(participant),
    }));

    let resultTxHash: string | null = null;
    // An earlier run, or somebody else, may have closed the day already.
    if (!(await this.stellar.getResult(row, players[0]!.address, day))) {
      resultTxHash = await this.stellar.closeDay(row, day);
    }
    for (const { userId, address } of players) {
      const result = await this.stellar.getResult(row, address, day);
      if (!result) throw new Error(`Day ${day} is not visible yet`);
      const key = { challengeId: row.id, userId, dayIndex: day };
      // Read again, because a check-in can arrive while the day is closed.
      const checkin = await this.db.checkin.findUnique({
        where: { challengeId_userId_dayIndex: key },
      });
      const { measuredValue = null, proofSalt = null } = checkin ?? {};
      const { inviteHash } = row;
      const isKnown =
        proofSalt !== null &&
        hashNumber({ inviteHash, address, day }, measuredValue, proofSalt) ===
          result.proofHash;
      const data = {
        ...result,
        submittedAt: new Date(),
        resultTxHash,
        // The player signed another number that never reached us.
        ...(!isKnown && { measuredValue: null, proofSalt: null }),
      };
      await this.db.checkin.upsert({
        where: { challengeId_userId_dayIndex: key },
        create: { ...key, ...data },
        update: data,
      });
    }
  }

  /** For contracts without a referee: our key records the result. */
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
    const address = getAddress(participant);

    const checkin = await this.close(row, userId, address, day);
    let resultTxHash: string | null = null;
    // An earlier run may have stopped between submitting and saving.
    if (!(await this.stellar.getResult(row, address, day))) {
      resultTxHash = await this.stellar.submitResult(row, {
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
    const proofSalt = newSalt();
    const { inviteHash } = row;
    const proofHash = hashNumber(
      { inviteHash, address, day: dayIndex },
      value,
      proofSalt,
    );
    await this.db.checkin.update({
      where: { id: checkin.id },
      data: { success, proofSalt, proofHash },
    });
    return { id: checkin.id, success, proofHash };
  }
}

function getAddress({ userId, user }: ChallengeRow['participants'][number]) {
  const address = user.wallet?.contractAddress;
  if (!address) throw new Error(`No wallet for participant ${userId}`);
  return address;
}
