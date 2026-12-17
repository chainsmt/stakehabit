import {
  Body,
  Controller,
  HttpCode,
  HttpException,
  Inject,
  Logger,
  Post,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ChannelsClient } from '@openzeppelin/relayer-plugin-channels';
import { CONFIG, type Config } from '../config.js';
import { checkRelayRequest, RelayRejected } from './relay-policy.js';

@Controller('relay')
export class RelayController {
  private readonly logger = new Logger(RelayController.name);
  private readonly channels: ChannelsClient;

  constructor(@Inject(CONFIG) private readonly config: Config) {
    this.channels = new ChannelsClient({
      baseUrl: config.relayerUrl,
      apiKey: config.relayerApiKey,
      timeout: 60_000,
    });
  }

  /** Responses follow the shape Smart Account Kit's relayer client expects. */
  @Post()
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  async relay(@Body() body: unknown) {
    try {
      const request = checkRelayRequest(body, this.config.stakehabitContractId);
      const { transactionId, hash, status } =
        await this.channels.submitSorobanTransaction(request);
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
