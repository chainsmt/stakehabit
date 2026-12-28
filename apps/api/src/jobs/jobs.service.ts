import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { CONFIG, type Config } from '../config.js';
import { Database } from '../database.js';
import { EventIndexer } from '../history/event-indexer.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { VerificationJob } from '../verification/verification.job.js';

const INTERVAL_MS = 10_000;
/** No new transaction starts after this. Vercel stops functions at 300 s. */
const BUDGET_MS = 200_000;
/** Longer than any run, so a crashed run is the only one that expires. */
const LEASE_MS = 330_000;

/**
 * Runs the background jobs. A server repeats them by itself; when CRON_SECRET
 * is set (serverless hosting), they run on requests to /jobs/run instead.
 */
@Injectable()
export class JobsService
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(JobsService.name);
  private readonly shutdown = new AbortController();
  private timer?: NodeJS.Timeout;
  private current: Promise<void> = Promise.resolve();

  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Database) private readonly db: Database,
    @Inject(VerificationJob) private readonly verification: VerificationJob,
    @Inject(EventIndexer) private readonly indexer: EventIndexer,
    @Inject(NotificationsService)
    private readonly notifications: NotificationsService,
  ) {}

  onApplicationBootstrap() {
    if (!this.config.cronSecret) void this.loop();
  }

  /** Waits for a run to stop, because it still has to release its lease. */
  async onApplicationShutdown() {
    this.shutdown.abort();
    clearTimeout(this.timer);
    await this.current;
  }

  private async loop(): Promise<void> {
    this.current = this.run().catch((error: unknown) =>
      this.logger.error(`Run failed: ${String(error)}`),
    );
    await this.current;
    if (this.shutdown.signal.aborted) return;
    this.timer = setTimeout(() => void this.loop(), INTERVAL_MS);
  }

  /** Does nothing while another instance runs, or just after a run. */
  async run(): Promise<void> {
    // One lease per contract: each deployment has its own challenges.
    const name = this.config.stakehabitContractId;
    const startedAt = Date.now();
    if (!(await this.acquire(name, startedAt))) return;
    const signal = AbortSignal.any([
      this.shutdown.signal,
      AbortSignal.timeout(BUDGET_MS),
    ]);
    try {
      const results = await Promise.allSettled([
        this.verification.run(signal),
        this.indexer.run(signal),
      ]);
      // Last, so it can report what the other jobs have just done.
      results.push(
        ...(await Promise.allSettled([this.notifications.run(signal)])),
      );
      for (const result of results) {
        if (result.status === 'rejected') {
          this.logger.error(`Job failed: ${String(result.reason)}`);
        }
      }
    } finally {
      await this.db.jobLease.update({
        where: { name },
        // Slightly shorter than the interval, so the loop never skips a turn.
        data: { lockedUntil: new Date(startedAt + INTERVAL_MS - 1_000) },
      });
    }
  }

  private async acquire(name: string, now: number): Promise<boolean> {
    await this.db.jobLease.createMany({
      data: { name, lockedUntil: new Date(0) },
      skipDuplicates: true,
    });
    const { count } = await this.db.jobLease.updateMany({
      where: { name, lockedUntil: { lte: new Date(now) } },
      data: { lockedUntil: new Date(now + LEASE_MS) },
    });
    return count === 1;
  }
}
