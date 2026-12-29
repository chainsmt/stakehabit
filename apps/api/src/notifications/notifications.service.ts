import { Inject, Injectable, Logger } from '@nestjs/common';
import { sendNotification, setVapidDetails } from 'web-push';
import type { SessionUser } from '../auth/auth.service.js';
import { withParticipants } from '../challenges/challenges.service.js';
import { CONFIG, duelContractIds, type Config } from '../config.js';
import { Database } from '../database.js';
import { getNotices, type Language, type Notice } from './notices.js';

const LOOKBACK_MS = 48 * 3_600_000;
const SEND_TIMEOUT_MS = 10_000;
/** The browser no longer accepts messages for this subscription. */
const GONE = new Set([404, 410]);

export interface Subscription {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  language: Language;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  readonly publicKey: string | null;

  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Database) private readonly db: Database,
  ) {
    const { vapidPublicKey, vapidPrivateKey, webOrigin } = config;
    this.publicKey =
      vapidPublicKey && vapidPrivateKey ? vapidPublicKey : null;
    if (vapidPublicKey && vapidPrivateKey) {
      // Push services require a contact and refuse http addresses.
      const subject = webOrigin.replace(/^http:/, 'https:');
      setVapidDetails(subject, vapidPublicKey, vapidPrivateKey);
    }
  }

  async subscribe(
    user: SessionUser,
    { endpoint, keys, language }: Subscription,
  ): Promise<void> {
    const data = {
      userId: user.id,
      p256dh: keys.p256dh,
      auth: keys.auth,
      language,
    };
    await this.db.pushSubscription.upsert({
      where: { endpoint },
      create: { endpoint, ...data },
      update: data,
    });
  }

  async unsubscribe(user: SessionUser, endpoint: string): Promise<void> {
    await this.db.pushSubscription.deleteMany({
      where: { endpoint, userId: user.id },
    });
  }

  /** Part of the background jobs. */
  async run(signal: AbortSignal): Promise<void> {
    if (!this.publicKey) return;
    const now = new Date();
    const since = new Date(now.getTime() - LOOKBACK_MS);
    const challenges = await this.db.challenge.findMany({
      where: {
        contractAddress: { in: duelContractIds(this.config) },
        participants: { some: { user: { pushSubscriptions: { some: {} } } } },
        OR: [
          { status: 'active' },
          { status: 'settled', endAt: { gt: since } },
          { status: 'cancelled', joinDeadline: { gt: since } },
        ],
      },
      include: withParticipants,
    });
    for (const challenge of challenges) {
      for (const notice of getNotices(challenge, now)) {
        if (signal.aborted) return;
        if (notice.kind === 'expired' && (await this.wasCancelled(challenge))) {
          continue;
        }
        await this.deliver(challenge.id, notice);
      }
    }
  }

  /** Whether the creator cancelled, instead of the invitation expiring. */
  private async wasCancelled(challenge: {
    inviteHash: string;
    joinDeadline: Date | null;
  }): Promise<boolean> {
    const event = await this.db.chainEvent.findFirst({
      where: { inviteHash: challenge.inviteHash, type: 'challenge_cancelled' },
    });
    return (
      !event ||
      !challenge.joinDeadline ||
      event.occurredAt < challenge.joinDeadline
    );
  }

  private async deliver(challengeId: string, notice: Notice): Promise<void> {
    const { userId, kind, title, body } = notice;
    const subscriptions = await this.db.pushSubscription.findMany({
      where: { userId },
    });
    if (subscriptions.length === 0) return;
    const { count } = await this.db.notification.createMany({
      data: { userId, challengeId, kind },
      skipDuplicates: true,
    });
    if (count === 0) return;

    const url = `/challenges/${challengeId}`;
    for (const { endpoint, p256dh, auth, language } of subscriptions) {
      const text = body[language === 'tr' ? 'tr' : 'en'];
      const payload = JSON.stringify({ title, body: text, url });
      try {
        await sendNotification(
          { endpoint, keys: { p256dh, auth } },
          payload,
          { TTL: 6 * 3_600, timeout: SEND_TIMEOUT_MS },
        );
      } catch (error) {
        const { statusCode = 0 } = error as { statusCode?: number };
        if (GONE.has(statusCode)) {
          await this.db.pushSubscription.deleteMany({ where: { endpoint } });
        } else {
          this.logger.warn(`Push failed with ${statusCode}: ${String(error)}`);
        }
      }
    }
  }
}
