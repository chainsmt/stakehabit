import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Keypair } from '@stellar/stellar-sdk';
import type { SessionUser } from '../auth/auth.service.js';
import {
  ChallengesService,
  type ChallengeRow,
} from '../challenges/challenges.service.js';
import { createSchema } from '../challenges/terms.js';
import { openDay } from '../checkins/days.js';
import { hashNumber, newSalt } from '../checkins/proof.js';
import { CONFIG, type Config } from '../config.js';
import { Database } from '../database.js';
import {
  ContractRejected,
  StellarService,
} from '../stellar/stellar.service.js';

/** Not a real Passkey, so nobody can sign in as the opponent. */
const OPPONENT_CREDENTIAL = 'practice-opponent';
/** The opponent's number for each day. The target is 10. */
const OPPONENT_PLAN = [12, 4];
/** Another round may use the opponent's sequence number first. */
const JOIN_ATTEMPTS = 3;

const TERMS = {
  title: 'Practice round',
  description:
    'Each day lasts one minute. The practice opponent meets the target on day 1 and misses it on day 2.',
  category: 'fitness',
  dailyTarget: 10,
  targetUnit: 'push-ups',
  durationDays: OPPONENT_PLAN.length,
  token: 'XLM' as const,
  stakeAmount: '50000000',
  timezone: 'UTC',
  utcOffsetSeconds: 0,
};

@Injectable()
export class PracticeService {
  private readonly logger = new Logger(PracticeService.name);

  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Database) private readonly db: Database,
    @Inject(StellarService) private readonly stellar: StellarService,
    @Inject(ChallengesService) private readonly challenges: ChallengesService,
  ) {}

  get available(): boolean {
    return this.config.practice !== null;
  }

  async start(user: SessionUser, inviteHash: string) {
    const { contractId } = this.settings();
    const input = createSchema.parse({ ...TERMS, inviteHash });
    const draft = await this.challenges.createDraft(user, input, contractId);
    return { draft, input };
  }

  /** Stakes the opponent's side. Repeating it does nothing. */
  async join(
    user: SessionUser,
    id: string,
    inviteSecret: string,
  ): Promise<void> {
    const { contractId, secret } = this.settings();
    const row = await this.challenges.sync(await this.challenges.load(id));
    if (row.contractAddress !== contractId) {
      throw new NotFoundException('This is not a practice round');
    }
    if (!row.participants.some((p) => p.userId === user.id)) {
      throw new ForbiddenException('You are not part of this challenge');
    }
    if (row.status === 'draft') {
      throw new ConflictException('Your stake is not on Stellar yet');
    }

    const player = Keypair.fromSecret(secret);
    const userId = await this.getOpponent(player.publicKey());
    // Saved first, so the numbers exist whenever the challenge is active.
    await this.db.checkin.createMany({
      data: OPPONENT_PLAN.map((measuredValue, dayIndex) => ({
        challengeId: row.id,
        userId,
        dayIndex,
        measuredValue,
        source: 'practice',
      })),
      skipDuplicates: true,
    });
    if (row.status === 'open') await this.stake(player, row, inviteSecret);
    await this.challenges.sync(row);
  }

  /**
   * Signs the opponent's number for the open day, like a person would. Part of
   * the background jobs, and does nothing for other challenges.
   */
  async checkIn(row: ChallengeRow, now: Date): Promise<void> {
    const { practice } = this.config;
    if (row.contractAddress !== practice?.contractId) return;
    const player = Keypair.fromSecret(practice.secret);
    const address = player.publicKey();
    const opponent = row.participants.find(
      ({ user }) => user.wallet?.contractAddress === address,
    );
    const day = openDay(row, now);
    const checkin = row.checkins.find(
      (c) => c.userId === opponent?.userId && c.dayIndex === day,
    );
    // The salt is saved after signing, so it marks the day as done.
    if (day === null || !checkin || checkin.proofSalt) return;

    const { inviteHash, dailyTarget } = row;
    const { id, measuredValue } = checkin;
    const proofSalt = newSalt();
    await this.stellar.checkInAs(player, row, day, {
      success: (measuredValue ?? 0) >= dailyTarget,
      proofHash: hashNumber({ inviteHash, address, day }, measuredValue, proofSalt),
    });
    await this.db.checkin.update({ where: { id }, data: { proofSalt } });
  }

  private async stake(
    player: Keypair,
    row: ChallengeRow,
    inviteSecret: string,
  ): Promise<void> {
    for (let attempt = 1; ; attempt++) {
      try {
        await this.stellar.joinAs(player, row, inviteSecret);
        return;
      } catch (error) {
        const chain = await this.stellar.getChallenge(row);
        if (chain?.opponent) return;
        if (error instanceof ContractRejected || attempt === JOIN_ATTEMPTS) {
          this.logger.warn(`Could not join ${row.id}: ${String(error)}`);
          throw new ConflictException(
            'The practice opponent could not join. Try again.',
          );
        }
      }
    }
  }

  private async getOpponent(contractAddress: string): Promise<string> {
    const { userId } = await this.db.wallet.upsert({
      where: { contractAddress },
      create: {
        contractAddress,
        credentialId: OPPONENT_CREDENTIAL,
        publicKey: new Uint8Array(),
        user: { create: { name: 'Practice opponent' } },
      },
      update: {},
    });
    return userId;
  }

  private settings() {
    const { practice } = this.config;
    if (!practice) throw new NotFoundException('Practice is not available');
    return practice;
  }
}
