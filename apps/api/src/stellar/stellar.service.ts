import { Inject, Injectable } from '@nestjs/common';
import { contract, rpc, scValToNative } from '@stellar/stellar-sdk';
import {
  CONFIG,
  NETWORK_PASSPHRASE,
  RPC_URL,
  WEBAUTHN_VERIFIER,
  type Config,
} from '../config.js';

export interface OnChainChallenge {
  id: bigint;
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
  get_challenge: Call<{ id: bigint }, contract.Result<OnChainChallenge>>;
}
interface SmartAccountReads {
  get_context_rule: Call<
    { context_rule_id: number },
    { signers: { tag: string; values: readonly unknown[] }[] }
  >;
}

@Injectable()
export class StellarService {
  private readonly rpc = new rpc.Server(RPC_URL);
  private stakehabit?: Promise<StakeHabitReads>;

  constructor(@Inject(CONFIG) private readonly config: Config) {}

  async getChallenge(id: bigint): Promise<OnChainChallenge> {
    this.stakehabit ??= client<StakeHabitReads>(
      this.config.stakehabitContractId,
    ).catch((error) => {
      this.stakehabit = undefined;
      throw error;
    });
    const { result } = await (await this.stakehabit).get_challenge({ id });
    return result.unwrap();
  }

  /** Return value of a confirmed transaction, or undefined. */
  async getReturnValue(txHash: string): Promise<unknown> {
    const tx = await this.rpc.pollTransaction(txHash, { attempts: 10 });
    if (tx.status !== rpc.Api.GetTransactionStatus.SUCCESS || !tx.returnValue) {
      return undefined;
    }
    return scValToNative(tx.returnValue);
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
