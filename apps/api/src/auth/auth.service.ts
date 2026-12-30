import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthenticationResponseJSON } from '@simplewebauthn/server';
import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { CONFIG, type Config } from '../config.js';
import { Database } from '../database.js';
import { StellarService } from '../stellar/stellar.service.js';
import { describePasskey, verifyPasskey } from './passkey.js';

const NONCE_TTL_MS = 5 * 60_000;
export const SESSION_TTL_MS = 7 * 24 * 60 * 60_000;

export const nameSchema = z.string().trim().min(1).max(40);

export interface SessionUser {
  id: string;
  name: string;
  address: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @Inject(CONFIG) private readonly config: Config,
    @Inject(Database) private readonly db: Database,
    @Inject(StellarService) private readonly stellar: StellarService,
  ) {}

  async createNonce(): Promise<string> {
    const now = Date.now();
    await this.db.authNonce.deleteMany({
      where: { expiresAt: { lt: new Date(now) } },
    });
    const { nonce } = await this.db.authNonce.create({
      data: {
        nonce: randomBytes(32).toString('base64url'),
        expiresAt: new Date(now + NONCE_TTL_MS),
      },
    });
    return nonce;
  }

  /** Verifies a wallet's Passkey and returns a new session token. */
  async signIn(input: {
    /** Left out when the Passkey has signed in here before. */
    address?: string | undefined;
    nonce: string;
    name?: string | undefined;
    response: AuthenticationResponseJSON;
  }): Promise<{ token: string; user: SessionUser }> {
    const { count } = await this.db.authNonce.deleteMany({
      where: { nonce: input.nonce, expiresAt: { gt: new Date() } },
    });
    if (count === 0) throw new UnauthorizedException('Sign-in request expired');

    const address = input.address ?? (await this.findWallet(input.response.id));
    if (!address) throw new NotFoundException('This Passkey is new here');
    const publicKey = await this.verify({ ...input, address });
    const wallet = await this.db.wallet.findUnique({
      where: { contractAddress: address },
      include: { user: true },
    });
    let user = wallet?.user;
    if (!user) {
      if (!input.name) throw new BadRequestException('A name is required');
      user = await this.db.user.create({
        data: {
          name: input.name,
          wallet: {
            create: {
              contractAddress: address,
              credentialId: input.response.id,
              publicKey: Uint8Array.from(publicKey),
            },
          },
        },
      });
    }

    const token = randomBytes(32).toString('base64url');
    await this.db.session.create({
      data: {
        tokenHash: hash(token),
        userId: user.id,
        expiresAt: new Date(Date.now() + SESSION_TTL_MS),
      },
    });
    return { token, user: { id: user.id, name: user.name, address } };
  }

  async getUser(token: string): Promise<SessionUser | null> {
    const session = await this.db.session.findUnique({
      where: { tokenHash: hash(token), expiresAt: { gt: new Date() } },
      include: { user: { include: { wallet: true } } },
    });
    if (!session?.user.wallet) return null;
    const { id, name, wallet } = session.user;
    return { id, name, address: wallet.contractAddress };
  }

  async signOutOthers(user: SessionUser, token: string): Promise<void> {
    await this.db.session.deleteMany({
      where: { userId: user.id, tokenHash: { not: hash(token) } },
    });
  }

  async signOut(token: string): Promise<void> {
    await this.db.session.deleteMany({ where: { tokenHash: hash(token) } });
  }

  private async findWallet(credentialId: string): Promise<string | undefined> {
    const wallet = await this.db.wallet.findFirst({
      where: {
        OR: [{ credentialId }, { backupPasskeys: { some: { credentialId } } }],
      },
    });
    return wallet?.contractAddress;
  }

  private async verify(input: {
    address: string;
    nonce: string;
    response: AuthenticationResponseJSON;
  }): Promise<Uint8Array> {
    try {
      const passkeys = await this.stellar.getPasskeys(input.address);
      const publicKey = passkeys.find(
        ({ credentialId }) => credentialId === input.response.id,
      )?.publicKey;
      const { nonce, response } = input;
      const origin = this.config.webOrigin;
      if (
        publicKey &&
        (await verifyPasskey({ response, nonce, origin, publicKey }))
      ) {
        return publicKey;
      }
      this.logger.warn(
        `Passkey refused: ${publicKey ? 'wrong signature' : 'not a signer'}, ${describePasskey(response)}`,
      );
    } catch (error) {
      this.logger.warn(
        `Passkey verification failed: ${String(error)}, ${describePasskey(input.response)}`,
      );
    }
    throw new UnauthorizedException(
      'Your Passkey could not be checked in this browser. Open this page in Chrome or Safari and try again.',
    );
  }
}

function hash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
