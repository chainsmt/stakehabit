import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { SessionUser } from '../auth/auth.service.js';
import { CONFIG, TESTNET_TOKENS, type Config } from '../config.js';
import { Database } from '../database.js';
import type { Prisma } from '../generated/prisma/client.js';
import {
  StellarService,
  type OnChainChallenge,
} from '../stellar/stellar.service.js';
import { hashTerms, tokenCode, type CreateInput } from './terms.js';

const STATUSES = ['open', 'active', 'settled', 'cancelled'] as const;
const withParticipants = {
  participants: { include: { user: { include: { wallet: true } } } },
} satisfies Prisma.ChallengeInclude;
type ChallengeRow = Prisma.ChallengeGetPayload<{
  include: typeof withParticipants;
}>;

@Injectable()
export class ChallengesService {
  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Database) private readonly db: Database,
    @Inject(StellarService) private readonly stellar: StellarService,
  ) {}

  async createDraft(user: SessionUser, input: CreateInput) {
    const { token, ...details } = input;
    const termsHash = hashTerms(input);
    const { id } = await this.db.challenge.create({
      data: {
        ...details,
        termsHash,
        contractAddress: this.config.stakehabitContractId,
        tokenAddress: TESTNET_TOKENS[token],
        participants: { create: { userId: user.id, role: 'creator' } },
      },
    });
    return {
      id,
      termsHash,
      contractAddress: this.config.stakehabitContractId,
    };
  }

  /** Links a confirmed creation transaction to its draft. */
  async confirmCreated(user: SessionUser, id: string, txHash: string) {
    const draft = await this.load(id);
    const isCreator = draft.participants.some(
      (p) => p.role === 'creator' && p.userId === user.id,
    );
    if (!isCreator) throw new ForbiddenException();
    if (draft.contractChallengeId !== null) return this.get(user, id);

    const contractId = await this.stellar.getReturnValue(txHash);
    if (typeof contractId !== 'bigint') {
      throw new BadRequestException('Not a challenge creation transaction');
    }
    const chain = await this.stellar.getChallenge(contractId);
    if (
      chain.creator !== user.address ||
      hex(chain.params.invite_hash) !== draft.inviteHash ||
      hex(chain.params.terms_hash) !== draft.termsHash
    ) {
      throw new BadRequestException('The transaction is for another challenge');
    }
    await this.db.challenge.update({
      where: { id },
      data: { contractChallengeId: contractId, ...chainState(chain) },
    });
    return this.get(user, id);
  }

  async list(user: SessionUser) {
    const rows = await this.db.challenge.findMany({
      where: {
        contractAddress: this.config.stakehabitContractId,
        status: { not: 'draft' },
        participants: { some: { userId: user.id } },
      },
      include: withParticipants,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((row) => toView(row, user));
  }

  /** Current state for a participant, refreshed from the contract. */
  async get(user: SessionUser, id: string) {
    const row = await this.sync(await this.load(id));
    if (!row.participants.some((p) => p.userId === user.id)) {
      throw new ForbiddenException('You are not part of this challenge');
    }
    return toView(row, user);
  }

  /** Public terms for someone who received the invitation link. */
  async getInvite(id: string) {
    const row = await this.sync(await this.load(id));
    const { creator, opponent: _, ...terms } = toView(row, null);
    return { ...terms, creator: { name: creator?.name } };
  }

  private async load(id: string): Promise<ChallengeRow> {
    const row = await this.db.challenge.findUnique({
      where: { id, contractAddress: this.config.stakehabitContractId },
      include: withParticipants,
    });
    if (!row) throw new NotFoundException('Challenge not found');
    return row;
  }

  private async sync(row: ChallengeRow): Promise<ChallengeRow> {
    if (
      row.contractChallengeId === null ||
      row.status === 'settled' ||
      row.status === 'cancelled'
    ) {
      return row;
    }
    const chain = await this.stellar.getChallenge(row.contractChallengeId);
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
  const side = (role: 'creator' | 'opponent') => {
    const participant = row.participants.find((p) => p.role === role);
    if (!participant) return null;
    return {
      name: participant.user.name,
      successfulDays: participant.successfulDays,
      isYou: participant.userId === user?.id,
    };
  };
  return {
    id: row.id,
    contractAddress: row.contractAddress,
    contractChallengeId: row.contractChallengeId?.toString() ?? null,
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
