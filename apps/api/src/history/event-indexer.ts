import {
  Inject,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from '@nestjs/common';
import { rpc, scValToNative } from '@stellar/stellar-sdk';
import { CONFIG, RPC_URL, type Config } from '../config.js';
import { Database } from '../database.js';
import type { Prisma } from '../generated/prisma/client.js';
import { repeat } from '../repeat.js';

const INTERVAL_MS = 10_000;
const PAGE_SIZE = 200;

/** Copies the contract's events into the database. */
@Injectable()
export class EventIndexer
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(EventIndexer.name);
  private readonly rpc = new rpc.Server(RPC_URL);
  private stop?: () => void;

  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Database) private readonly db: Database,
  ) {}

  onApplicationBootstrap() {
    this.stop = repeat(() => this.run(), INTERVAL_MS, this.logger);
  }

  onApplicationShutdown() {
    this.stop?.();
  }

  private async run(): Promise<void> {
    const contractAddress = this.config.stakehabitContractId;
    const filters: rpc.Api.EventFilter[] = [
      { type: 'contract', contractIds: [contractAddress] },
    ];
    const { oldestLedger } = await this.rpc.getHealth();
    const saved = await this.db.eventCursor.findUnique({
      where: { contractAddress },
    });
    let cursor = saved?.cursor;
    if (cursor && cursorLedger(cursor) < oldestLedger) {
      this.logger.warn('Events were missed while the indexer was offline');
      cursor = undefined;
    }

    for (;;) {
      const page = await this.rpc.getEvents(
        cursor
          ? { cursor, filters, limit: PAGE_SIZE }
          : // One ledger later, because the oldest one can expire meanwhile.
            { startLedger: oldestLedger + 1, filters, limit: PAGE_SIZE },
      );
      await this.db.$transaction([
        this.db.chainEvent.createMany({
          data: page.events.map((event) => toRow(event, contractAddress)),
          skipDuplicates: true,
        }),
        this.db.eventCursor.upsert({
          where: { contractAddress },
          create: { contractAddress, cursor: page.cursor },
          update: { cursor: page.cursor },
        }),
      ]);
      const done =
        page.cursor === cursor ||
        cursorLedger(page.cursor) >= page.latestLedger;
      cursor = page.cursor;
      if (done) return;
    }
  }
}

function cursorLedger(cursor: string): number {
  return Number(BigInt(cursor.split('-')[0] ?? 0) >> 32n);
}

function toRow(event: rpc.Api.EventResponse, contractAddress: string) {
  const [type, subject] = event.topic.map((topic) => scValToNative(topic));
  return {
    id: event.id,
    contractAddress,
    type: String(type),
    inviteHash: subject instanceof Uint8Array ? toHex(subject) : null,
    txHash: event.txHash,
    occurredAt: new Date(event.ledgerClosedAt),
    payload: toJson(scValToNative(event.value)),
  };
}

function toHex(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString('hex');
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(
    JSON.stringify(value ?? {}, (_, item: unknown) => {
      if (typeof item === 'bigint') return item.toString();
      return item instanceof Uint8Array ? toHex(item) : item;
    }),
  ) as Prisma.InputJsonValue;
}
