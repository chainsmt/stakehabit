import { Inject, Injectable } from '@nestjs/common';
import { contract, Keypair, rpc } from '@stellar/stellar-sdk';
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
type Result<T> = contract.Result<T>;
interface StakeHabit {
  get_challenge: Call<{ id: Uint8Array }, Result<OnChainChallenge>>;
  get_result: Call<
    { id: Uint8Array; participant: string; day: number },
    unknown
  >;
  submit_daily_result: Call<
    {
      id: Uint8Array;
      participant: string;
      day: number;
      success: boolean;
      proof_hash: Uint8Array;
    },
    Result<void>
  >;
  finalize_challenge: Call<{ id: Uint8Array }, Result<void>>;
  cancel_challenge: Call<{ id: Uint8Array }, Result<void>>;
  get_claimable: Call<{ recipient: string; token: string }, bigint>;
}

/** The contract refused a call, e.g. because it is too early. */
export class ContractRejected extends Error {}
interface ContextRule {
  context_type: { tag: string };
  valid_until?: number | null;
  signers: { tag: string; values: readonly unknown[] }[];
  policies: string[];
}

interface SmartAccountReads {
  get_context_rule: Call<
    { context_rule_id: number },
    ContextRule | { error: unknown }
  >;
  /** Rules that exist now. IDs of removed rules are not used again. */
  get_context_rules_count: () => Promise<contract.AssembledTransaction<number>>;
}

/** Rules are read in batches, up to a limit that bounds a sign-in. */
const RULE_BATCH = 4;
const MAX_RULE_IDS = 40;

export interface WalletPasskey {
  ruleId: number;
  credentialId: string;
  publicKey: Uint8Array;
}

@Injectable()
export class StellarService {
  private stakehabit?: Promise<StakeHabit>;

  constructor(@Inject(CONFIG) private readonly config: Config) {}

  /** Undefined when the contract does not know the challenge. */
  async getChallenge(
    inviteHash: string,
  ): Promise<OnChainChallenge | undefined> {
    const { result } = await (
      await this.connect()
    ).get_challenge({ id: bytes(inviteHash) });
    return result.isOk() ? result.unwrap() : undefined;
  }

  async hasResult(
    inviteHash: string,
    participant: string,
    day: number,
  ): Promise<boolean> {
    const stakehabit = await this.connect();
    const { result } = await stakehabit.get_result({
      id: bytes(inviteHash),
      participant,
      day,
    });
    return result !== undefined && result !== null;
  }

  /** Payouts the contract still holds because their transfer failed. */
  async getClaimable(recipient: string, token: string): Promise<bigint> {
    const stakehabit = await this.connect();
    return (await stakehabit.get_claimable({ recipient, token })).result;
  }

  /** Records a result with the verifier key and returns the transaction. */
  async submitResult(input: {
    inviteHash: string;
    participant: string;
    day: number;
    success: boolean;
    proofHash: string;
  }): Promise<string> {
    const { participant, day, success } = input;
    return send(
      await (
        await this.connect()
      ).submit_daily_result({
        id: bytes(input.inviteHash),
        participant,
        day,
        success,
        proof_hash: bytes(input.proofHash),
      }),
    );
  }

  async finalize(inviteHash: string): Promise<string> {
    const stakehabit = await this.connect();
    return send(
      withPayoutHeadroom(
        await stakehabit.finalize_challenge({ id: bytes(inviteHash) }),
      ),
    );
  }

  /** Refunds the creator after the invitation has expired. */
  async refundExpired(inviteHash: string): Promise<string> {
    const stakehabit = await this.connect();
    return send(
      withPayoutHeadroom(
        await stakehabit.cancel_challenge({ id: bytes(inviteHash) }),
      ),
    );
  }

  private connect(): Promise<StakeHabit> {
    const verifier = Keypair.fromSecret(this.config.verifierSecret);
    this.stakehabit ??= client<StakeHabit>(this.config.stakehabitContractId, {
      publicKey: verifier.publicKey(),
      ...contract.basicNodeSigner(verifier, NETWORK_PASSPHRASE),
    }).catch((error) => {
      this.stakehabit = undefined;
      throw error;
    });
    return this.stakehabit;
  }

  /**
   * The Passkeys that control the wallet alone. A rule without a policy needs
   * all of its signers, so each Passkey has a rule of its own.
   */
  async getPasskeys(wallet: string): Promise<WalletPasskey[]> {
    const account = await client<SmartAccountReads>(wallet);
    const count = (await account.get_context_rules_count()).result;
    const passkeys: (WalletPasskey | null)[] = [];
    let found = 0;
    for (let first = 0; found < count && first < MAX_RULE_IDS; ) {
      const size = Math.min(RULE_BATCH, first === 0 ? count : RULE_BATCH);
      const rules = await Promise.all(
        Array.from({ length: size }, (_, i) => readRule(account, first + i)),
      );
      rules.forEach((rule, i) => {
        if (rule) found++;
        passkeys.push(toPasskey(first + i, rule));
      });
      first += size;
    }
    return passkeys.filter((passkey) => passkey !== null);
  }
}

/** Null when the wallet has no rule with this ID. */
async function readRule(
  account: SmartAccountReads,
  id: number,
): Promise<ContextRule | null> {
  const { result } = await account.get_context_rule({ context_rule_id: id });
  // The SDK returns the errors that the contract declares.
  return 'signers' in result ? result : null;
}

function toPasskey(
  ruleId: number,
  rule: ContextRule | null,
): WalletPasskey | null {
  const [signer, ...others] = rule?.signers ?? [];
  if (
    !rule ||
    !signer ||
    others.length > 0 ||
    rule.policies.length > 0 ||
    rule.context_type.tag !== 'Default' ||
    typeof rule.valid_until === 'number'
  ) {
    return null;
  }
  const [verifier, keyData] = signer.values;
  if (
    signer.tag !== 'External' ||
    verifier !== WEBAUTHN_VERIFIER ||
    !(keyData instanceof Uint8Array)
  ) {
    return null;
  }
  return {
    ruleId,
    credentialId: Buffer.from(keyData.subarray(65)).toString('base64url'),
    publicKey: keyData.subarray(0, 65),
  };
}

function bytes(hex: string): Uint8Array {
  return Buffer.from(hex, 'hex');
}

/** Covers two payouts, which is the most that one call makes. */
const EXTRA_WRITE_BYTES = 2_048;
/** In stroops. More than the network charges for the extra bytes. */
const EXTRA_RESOURCE_FEE = 100_000n;

/**
 * Raises the simulated limits of a call that pays out. When the recipient is
 * frozen, the contract keeps the payout and rolls the transfer back. The
 * simulation leaves the rolled-back writes out, but the network counts them
 * and would reject the call. Must run before the result is read, because the
 * SDK copies the limits then.
 */
function withPayoutHeadroom<T>(
  transaction: contract.AssembledTransaction<T>,
): contract.AssembledTransaction<T> {
  const { simulation } = transaction;
  if (simulation && rpc.Api.isSimulationSuccess(simulation)) {
    const { transactionData } = simulation;
    const { resources, resourceFee } = transactionData.build();
    transactionData
      .setResources(
        Number(resources.instructions),
        Number(resources.diskReadBytes),
        Number(resources.writeBytes) + EXTRA_WRITE_BYTES,
      )
      .setResourceFee(BigInt(resourceFee) + EXTRA_RESOURCE_FEE);
  }
  return transaction;
}

async function send(
  transaction: contract.AssembledTransaction<Result<void>>,
): Promise<string> {
  if (transaction.result.isErr()) {
    throw new ContractRejected(transaction.result.unwrapErr().message);
  }
  const { getTransactionResponse } = await transaction.signAndSend();
  if (getTransactionResponse?.status !== 'SUCCESS') {
    throw new Error(`Transaction ended as ${getTransactionResponse?.status}`);
  }
  return getTransactionResponse.txHash;
}

function client<T>(
  contractId: string,
  signer?: Partial<contract.ClientOptions>,
): Promise<T> {
  return contract.Client.from<T>({
    ...signer,
    contractId,
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
  });
}
