import { Inject, Injectable } from '@nestjs/common';
import { contract } from '@stellar/stellar-sdk';
import {
  CONFIG,
  NETWORK_PASSPHRASE,
  RPC_URL,
  WEBAUTHN_VERIFIER,
  type Config,
} from '../config.js';

export interface OnChainChallenge {
  creator: string;
  opponent: string | null | undefined;
  params: { terms_hash: Uint8Array; invite_hash: Uint8Array };
  join_deadline: bigint;
  start_timestamp: bigint;
  end_timestamp: bigint;
  creator_score: number;
  opponent_score: number;
  status: number;
}

type Call<A, R> = (args: A) => Promise<contract.AssembledTransaction<R>>;
interface StakeHabitReads {
  get_challenge: Call<{ id: Uint8Array }, contract.Result<OnChainChallenge>>;
}
interface SmartAccountReads {
  get_context_rule: Call<
    { context_rule_id: number },
    { signers: { tag: string; values: readonly unknown[] }[] }
  >;
}

@Injectable()
export class StellarService {
  private stakehabit?: Promise<StakeHabitReads>;

  constructor(@Inject(CONFIG) private readonly config: Config) {}

  /** Undefined when the contract does not know the challenge. */
  async getChallenge(
    inviteHash: string,
  ): Promise<OnChainChallenge | undefined> {
    this.stakehabit ??= client<StakeHabitReads>(
      this.config.stakehabitContractId,
    ).catch((error) => {
      this.stakehabit = undefined;
      throw error;
    });
    const { result } = await (
      await this.stakehabit
    ).get_challenge({ id: Buffer.from(inviteHash, 'hex') });
    return result.isOk() ? result.unwrap() : undefined;
  }

  /**
   * Public key of a Passkey that controls the wallet, read from the wallet's
   * default rule. Undefined when the Passkey is not a signer.
   */
  async getPasskeyPublicKey(
    wallet: string,
    credentialId: Uint8Array,
  ): Promise<Uint8Array | undefined> {
    const account = await client<SmartAccountReads>(wallet);
    const { result } = await account.get_context_rule({ context_rule_id: 0 });
    for (const { tag, values } of result.signers) {
      const [verifier, keyData] = values;
      if (
        tag === 'External' &&
        verifier === WEBAUTHN_VERIFIER &&
        keyData instanceof Uint8Array &&
        Buffer.from(keyData.subarray(65)).equals(credentialId)
      ) {
        return keyData.subarray(0, 65);
      }
    }
    return undefined;
  }
}

function client<T>(contractId: string): Promise<T> {
  return contract.Client.from<T>({
    contractId,
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
  });
}
