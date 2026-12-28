import { Controller, Get, Inject, UseGuards } from '@nestjs/common';
import type { SessionUser } from '../auth/auth.service.js';
import { CurrentUser, SessionGuard } from '../auth/session.guard.js';
import { tokenCode } from '../challenges/terms.js';
import {
  CONFIG,
  contractIds,
  TESTNET_TOKENS,
  type Config,
} from '../config.js';
import { Database } from '../database.js';
import { StellarService } from '../stellar/stellar.service.js';
import { toMovement } from './movements.js';

@Controller('wallet/me')
@UseGuards(SessionGuard)
export class HistoryController {
  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Database) private readonly db: Database,
    @Inject(StellarService) private readonly stellar: StellarService,
  ) {}

  /** Payouts that could not be delivered and wait in the contract. */
  @Get('claimable')
  async claimable(@CurrentUser() user: SessionUser) {
    const payouts = await Promise.all(
      contractIds(this.config).flatMap((contractAddress) =>
        Object.entries(TESTNET_TOKENS).map(async ([token, address]) => ({
          contractAddress,
          token,
          amount: await this.stellar.getClaimable(
            contractAddress,
            user.address,
            address,
          ),
        })),
      ),
    );
    return payouts
      .filter(({ amount }) => amount > 0n)
      .map((payout) => ({ ...payout, amount: payout.amount.toString() }));
  }

  /** Stakes, refunds, and winnings, newest first. */
  @Get('transactions')
  async transactions(@CurrentUser() user: SessionUser) {
    const contractAddress = { in: contractIds(this.config) };
    const participations = await this.db.participant.findMany({
      where: { userId: user.id, challenge: { contractAddress } },
      include: { challenge: true },
    });
    const byHash = new Map(
      participations.map((p) => [p.challenge.inviteHash, p]),
    );
    const events = await this.db.chainEvent.findMany({
      where: { contractAddress, inviteHash: { in: [...byHash.keys()] } },
      orderBy: { id: 'desc' },
    });
    return events.flatMap((event) => {
      const participation = byHash.get(event.inviteHash ?? '');
      if (!participation) return [];
      const { role, challenge } = participation;
      const stakeAmount = BigInt(challenge.stakeAmount.toFixed(0));
      const movement = toMovement(event, { role, stakeAmount }, user.address);
      if (!movement) return [];
      return {
        id: event.id,
        kind: movement.kind,
        amount: movement.amount.toString(),
        token: tokenCode(challenge.tokenAddress),
        challenge: { id: challenge.id, title: challenge.title },
        txHash: event.txHash,
        occurredAt: event.occurredAt,
      };
    });
  }
}
