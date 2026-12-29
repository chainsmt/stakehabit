import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type { SessionUser } from '../auth/auth.service.js';
import { startedDays } from '../checkins/days.js';
import {
  CONFIG,
  contractIds,
  isLegacy,
  practiceContractIds,
  TESTNET_TOKENS,
  type Config,
} from '../config.js';
import { Database } from '../database.js';
import type { Prisma } from '../generated/prisma/client.js';
import {
  StellarService,
  type OnChainChallenge,
} from '../stellar/stellar.service.js';
import { describeEvent } from './events.js';
import { hashTerms, tokenCode, type CreateInput } from './terms.js';

const DRAFT_CHECK_MS = 60 * 60_000;
const STATUSES = ['open', 'active', 'settled', 'cancelled'] as const;
export const withParticipants = {
  // Always the creator first, so results are recorded in the same order.
  participants: {
    include: { user: { include: { wallet: true } } },
    orderBy: { role: 'asc' },
  },
  checkins: { orderBy: { dayIndex: 'asc' } },
} satisfies Prisma.ChallengeInclude;
export type ChallengeRow = Prisma.ChallengeGetPayload<{
  include: typeof withParticipants;
}>;

@Injectable()
export class ChallengesService {
  private readonly logger = new Logger(ChallengesService.name);

  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Database) private readonly db: Database,
    @Inject(StellarService) private readonly stellar: StellarService,
  ) {}

  async createDraft(
    user: SessionUser,
    input: CreateInput,
    contractAddress = this.config.stakehabitContractId,
  ) {
    const { token, ...details } = input;
    const termsHash = hashTerms(input);
    const { id } = await this.db.challenge.create({
      data: {
        ...details,
        termsHash,
        contractAddress,
        tokenAddress: TESTNET_TOKENS[token],
        participants: { create: { userId: user.id, role: 'creator' } },
      },
    });
    return { id, termsHash, contractAddress };
  }

  async list(user: SessionUser) {
    await this.syncDrafts(user);
    const rows = await this.db.challenge.findMany({
      where: {
        contractAddress: { in: contractIds(this.config) },
        status: { not: 'draft' },
        participants: { some: { userId: user.id } },
      },
      include: withParticipants,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => this.view(row, user));
  }

  /** Current state for a participant, refreshed from the contract. */
  async get(user: SessionUser, id: string) {
    const row = await this.refresh(await this.load(id));
    if (!row.participants.some((p) => p.userId === user.id)) {
      throw new ForbiddenException('You are not part of this challenge');
    }
    return this.view(row, user);
  }

  /** Every transaction of the challenge, oldest first. */
  async getTransactions(user: SessionUser, id: string) {
    const row = await this.load(id);
    if (!row.participants.some((p) => p.userId === user.id)) {
      throw new ForbiddenException('You are not part of this challenge');
    }
    const { contractAddress, inviteHash } = row;
    const events = await this.db.chainEvent.findMany({
      where: {
        inviteHash,
        OR: [
          { contractAddress },
          {
            contractAddress: this.config.refereeContractId,
            // Anyone can use the referee for a contract of their own.
            payload: { path: ['stakehabit'], equals: contractAddress },
          },
        ],
      },
      orderBy: { id: 'asc' },
    });
    return events.map((event) => describeEvent(event, row));
  }

  /** Public terms for someone who received the invitation link. */
  async getInvite(id: string) {
    const row = await this.refresh(await this.load(id));
    const { creator, opponent: _, ...terms } = this.view(row, null);
    return { ...terms, creator: { name: creator?.name } };
  }

  private view(row: ChallengeRow, user: SessionUser | null) {
    const { contractAddress } = row;
    return {
      ...toView(row, user),
      practice: practiceContractIds(this.config).includes(contractAddress),
      /** Contract where the players sign their days, if there is one. */
      referee: isLegacy(this.config, contractAddress)
        ? null
        : this.config.refereeContractId,
    };
  }

  async load(id: string): Promise<ChallengeRow> {
    const row = await this.db.challenge.findUnique({
      where: { id, contractAddress: { in: contractIds(this.config) } },
      include: withParticipants,
    });
    if (!row) throw new NotFoundException('Challenge not found');
    return row;
  }

  /** Finds stakes that were made while the browser lost its connection. */
  private async syncDrafts(user: SessionUser): Promise<void> {
    const drafts = await this.db.challenge.findMany({
      where: {
        contractAddress: { in: contractIds(this.config) },
        status: 'draft',
        createdAt: { gt: new Date(Date.now() - DRAFT_CHECK_MS) },
        participants: { some: { userId: user.id } },
      },
      include: withParticipants,
      orderBy: { createdAt: 'desc' },
      take: 5,
    });
    await Promise.all(drafts.map((draft) => this.refresh(draft)));
  }

  /** Like `sync`, but shows the last known state when Stellar is unreachable. */
  private async refresh(row: ChallengeRow): Promise<ChallengeRow> {
    try {
      return await this.sync(row);
    } catch (error) {
      this.logger.warn(`Could not refresh ${row.id}: ${describe(error)}`);
      return row;
    }
  }

  /** Copies the contract state into the database. */
  async sync(row: ChallengeRow): Promise<ChallengeRow> {
    if (row.status === 'settled' || row.status === 'cancelled') return row;
    const chain = await this.stellar.getChallenge(row);
    if (!chain) return row;
    const creator = row.participants.find((p) => p.role === 'creator');
    if (
      chain.creator !== creator?.user.wallet?.contractAddress ||
      hex(chain.params.terms_hash) !== row.termsHash
    ) {
      // Someone else used this hash or changed the terms.
      return row;
    }
    const scores = {
      creator: chain.creator_score,
      opponent: chain.opponent_score,
    };
    const opponent = chain.opponent
      ? await this.db.wallet.findUnique({
          where: { contractAddress: chain.opponent },
        })
      : null;
    await this.db.$transaction([
      this.db.challenge.update({
        where: { id: row.id },
        data: chainState(chain),
      }),
      ...(['creator', 'opponent'] as const).map((role) =>
        this.db.participant.updateMany({
          where: { challengeId: row.id, role },
          data: { successfulDays: scores[role] },
        }),
      ),
      ...(opponent
        ? [
            this.db.participant.upsert({
              where: {
                challengeId_role: { challengeId: row.id, role: 'opponent' },
              },
              create: {
                challengeId: row.id,
                userId: opponent.userId,
                role: 'opponent',
                successfulDays: scores.opponent,
              },
              update: {},
            }),
          ]
        : []),
    ]);
    return this.load(row.id);
  }
}

/** RPC errors are plain objects. */
function describe(error: unknown): string {
  return error instanceof Error ? error.message : JSON.stringify(error);
}

function hex(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('hex');
}

function chainState(chain: OnChainChallenge) {
  const date = (seconds: bigint) =>
    seconds === 0n ? null : new Date(Number(seconds) * 1000);
  const status = STATUSES[chain.status];
  if (!status) throw new Error(`Unknown challenge status ${chain.status}`);
  return {
    status,
    joinDeadline: date(chain.join_deadline),
    startAt: date(chain.start_timestamp),
    endAt: date(chain.end_timestamp),
  };
}

function toView(row: ChallengeRow, user: SessionUser | null) {
  const started = startedDays(row, new Date());
  const side = (role: 'creator' | 'opponent') => {
    const participant = row.participants.find((p) => p.role === role);
    if (!participant) return null;
    return {
      name: participant.user.name,
      address: participant.user.wallet?.contractAddress ?? null,
      successfulDays: participant.successfulDays,
      isYou: participant.userId === user?.id,
      days: Array.from({ length: row.durationDays }, (_, day) => {
        // The practice opponent's numbers are saved before their day.
        const checkin =
          day < started
            ? row.checkins.find(
                (c) => c.userId === participant.userId && c.dayIndex === day,
              )
            : undefined;
        return {
          value: checkin?.measuredValue ?? null,
          note: checkin?.note ?? '',
          /** Null until the contract has the result. */
          success: checkin?.submittedAt ? checkin.success : null,
          /** With it, players can recompute the hash that is on Stellar. */
          salt: checkin?.submittedAt ? checkin.proofSalt : null,
        };
      }),
    };
  };
  return {
    id: row.id,
    contractAddress: row.contractAddress,
    inviteHash: row.inviteHash,
    title: row.title,
    description: row.description,
    category: row.category,
    dailyTarget: row.dailyTarget,
    targetUnit: row.targetUnit,
    durationDays: row.durationDays,
    stakeAmount: row.stakeAmount.toFixed(0),
    token: tokenCode(row.tokenAddress),
    verificationMethod: row.verificationMethod,
    timezone: row.timezone,
    status: row.status,
    joinDeadline: row.joinDeadline,
    startAt: row.startAt,
    endAt: row.endAt,
    creator: side('creator'),
    opponent: side('opponent'),
  };
}
