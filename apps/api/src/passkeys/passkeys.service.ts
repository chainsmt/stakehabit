import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { AuthService, type SessionUser } from '../auth/auth.service.js';
import { Database } from '../database.js';
import { StellarService } from '../stellar/stellar.service.js';

/** RPC servers may lag a ledger behind the transaction. */
const ATTEMPTS = 5;
const RETRY_MS = 2_000;

export interface Birth {
  birthWasmHash: string;
  creationTransactionHash: string;
  creationLedger: number;
  birthConstructorArgsHash: string;
}

@Injectable()
export class PasskeysService {
  constructor(
    @Inject(Database) private readonly db: Database,
    @Inject(StellarService) private readonly stellar: StellarService,
    @Inject(AuthService) private readonly auth: AuthService,
  ) {}

  /** Passkeys that control the wallet. Only backups have a name and a birth. */
  async list(user: SessionUser) {
    const [passkeys, backups] = await Promise.all([
      this.stellar.getPasskeys(user.address),
      this.db.backupPasskey.findMany({
        where: { wallet: { userId: user.id } },
      }),
    ]);
    return passkeys.map(({ ruleId, credentialId, publicKey }) => {
      const backup = backups.find((b) => b.credentialId === credentialId);
      return {
        ruleId,
        credentialId,
        publicKey: Buffer.from(publicKey).toString('hex'),
        name: backup?.name ?? null,
        birth: backup?.birth ?? null,
      };
    });
  }

  /** Remembers a Passkey that the wallet has already accepted on Stellar. */
  async add(
    user: SessionUser,
    { credentialId, name, birth }: { credentialId: string; name: string; birth: Birth },
  ): Promise<void> {
    await this.waitFor(user, credentialId, true);
    const wallet = { connect: { contractAddress: user.address } };
    await this.db.backupPasskey.upsert({
      where: { credentialId, wallet: { userId: user.id } },
      create: { credentialId, name, birth: { ...birth }, wallet },
      update: { name },
    });
  }

  /**
   * Forgets a Passkey that the wallet no longer accepts. Other sessions end,
   * because the removed Passkey may have opened them.
   */
  async remove(
    user: SessionUser,
    token: string,
    credentialId: string,
  ): Promise<void> {
    await this.waitFor(user, credentialId, false);
    await this.db.backupPasskey.deleteMany({
      where: { credentialId, wallet: { userId: user.id } },
    });
    await this.auth.signOutOthers(user, token);
  }

  private async waitFor(
    user: SessionUser,
    credentialId: string,
    expected: boolean,
  ): Promise<void> {
    for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
      const passkeys = await this.stellar.getPasskeys(user.address);
      const found = passkeys.some((p) => p.credentialId === credentialId);
      if (found === expected) return;
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    }
    throw new ConflictException(
      'Stellar does not show this change yet. Try again in a minute.',
    );
  }
}
