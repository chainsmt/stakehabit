import {
  Body,
  Controller,
  HttpCode,
  HttpException,
  Inject,
  Logger,
  Post,
} from '@nestjs/common';
import type { ChannelsClient } from '@openzeppelin/relayer-plugin-channels';
import { CONFIG, contractIds, type Config } from '../config.js';
import { Database } from '../database.js';
import { RateLimit } from '../rate-limit.js';
import { checkRelayRequest, RelayRejected } from './relay-policy.js';
import { createRelayer } from './relayer.js';
import { retryLate } from './retry-late.js';

@Controller('relay')
export class RelayController {
  private readonly logger = new Logger(RelayController.name);
  private readonly channels: ChannelsClient;

  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Database) private readonly db: Database,
  ) {
    this.channels = createRelayer(config);
  }

  /** Responses follow the shape Smart Account Kit's relayer client expects. */
  @Post()
  @HttpCode(200)
  @RateLimit(150)
  async relay(@Body() body: unknown) {
    try {
      const { name, wallet, ...request } = checkRelayRequest(body, {
        stakehabit: contractIds(this.config),
        referee: this.config.refereeContractId,
      });
      if (wallet && !(await this.isKnown(wallet))) {
        throw new RelayRejected('This transaction is not sponsored');
      }
      const { transactionId, hash, status } = await this.record(name, () =>
        retryLate(() => this.channels.submitSorobanTransaction(request)),
      );
      return { success: true, data: { transactionId, hash, status } };
    } catch (error) {
      if (error instanceof RelayRejected) {
        throw failure(400, error.message, 'INVALID_PARAMS');
      }
      const { message, code } = describe(error);
      this.logger.warn(`Relayer failed: ${code} ${message}`);
      throw failure(502, message, code);
    }
  }

  private async isKnown(contractAddress: string): Promise<boolean> {
    return (await this.db.wallet.count({ where: { contractAddress } })) > 0;
  }

  /** Stores the outcome. A failed insert must not hide the transaction. */
  private async record<T>(name: string, submit: () => Promise<T>): Promise<T> {
    let succeeded = false;
    try {
      const result = await submit();
      succeeded = true;
      return result;
    } finally {
      await this.db.relayRequest
        .create({ data: { name, succeeded } })
        .catch((error: unknown) =>
          this.logger.warn(`Could not record a request: ${String(error)}`),
        );
    }
  }
}

function failure(status: number, message: string, code: string) {
  return new HttpException({ success: false, message, code }, status);
}

function describe(error: unknown) {
  const { message, errorDetails } = error as {
    message?: string;
    errorDetails?: { code?: string };
  };
  return {
    message: message ?? 'Relayer request failed',
    code: errorDetails?.code ?? 'RELAYER_ERROR',
  };
}
