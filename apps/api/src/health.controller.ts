import {
  Controller,
  Get,
  Inject,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { CONFIG, duelContractIds, type Config } from './config.js';
import { Database } from './database.js';

/** Results are recorded within a day, so this much delay needs attention. */
const OVERDUE_MS = 12 * 3_600_000;

@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Database) private readonly db: Database,
  ) {}

  /** Fails when the database is away or finished challenges are stuck. */
  @Get()
  async check() {
    let overdue: number;
    try {
      overdue = await this.db.challenge.count({
        where: {
          contractAddress: { in: duelContractIds(this.config) },
          status: 'active',
          endAt: { lt: new Date(Date.now() - OVERDUE_MS) },
        },
      });
    } catch (error) {
      this.logger.error(`Database check failed: ${String(error)}`);
      throw new ServiceUnavailableException('The database is unavailable');
    }
    if (overdue > 0) {
      throw new ServiceUnavailableException(`${overdue} challenges are overdue`);
    }
    return { status: 'ok' };
  }
}
