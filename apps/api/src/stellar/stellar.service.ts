import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ChannelsClient } from '@openzeppelin/relayer-plugin-channels';
import { contract, Keypair, rpc } from '@stellar/stellar-sdk';
import { createRelayer } from '../relay/relayer.js';
import { retryBusy } from './retry-busy.js';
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
    { success: boolean; proof_hash: Uint8Array } | null | undefined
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
  join_challenge: Call<
    { id: Uint8Array; opponent: string; invite_secret: Uint8Array },
    Result<void>
  >;
}

/** One day of a player in the referee contract. */
interface RefereeDay {
  stakehabit: string;
  id: Uint8Array;
  player: string;
  day: number;
}
interface Referee {
  check_in: Call<
    RefereeDay & { met: boolean; proof_hash: Uint8Array },
    Result<void>
  >;
  close_day: Call<Omit<RefereeDay, 'player'>, Result<void>>;
  get_check_in: Call<
    RefereeDay,
    { met: boolean; proof_hash: Uint8Array } | null | undefined
  >;
}

/** Whether the target was met, and the salted hash of the number. */
export interface DayResult {
  success: boolean;
  proofHash: string;
}

/** Where a challenge is on Stellar. */
export interface OnChainRef {
  contractAddress: string;
  inviteHash: string;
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
  private readonly logger = new Logger(StellarService.name);
  private readonly clients = new Map<string, Promise<unknown>>();
  private readonly relayer: ChannelsClient;
  private readonly rpc = new rpc.Server(RPC_URL);
  private queue: Promise<unknown> = Promise.resolve();

  constructor(@Inject(CONFIG) private readonly config: Config) {
    this.relayer = createRelayer(config);
  }

  /** Undefined when the contract does not know the challenge. */
  async getChallenge(
    challenge: OnChainRef,
  ): Promise<OnChainChallenge | undefined> {
    const stakehabit = await this.connect(challenge.contractAddress);
    const { result } = await retryBusy(() =>
      stakehabit.get_challenge({ id: bytes(challenge.inviteHash) }),
    );
    return result.isOk() ? result.unwrap() : undefined;
  }

  /** The recorded result, which is final. */
  async getResult(
    challenge: OnChainRef,
    participant: string,
    day: number,
  ): Promise<DayResult | null> {
    const stakehabit = await this.connect(challenge.contractAddress);
    const { result } = await retryBusy(() =>
      stakehabit.get_result({ id: bytes(challenge.inviteHash), participant, day }),
    );
    return result
      ? { success: result.success, proofHash: hex(result.proof_hash) }
      : null;
  }

  /** What the player has signed for the day so far. */
  async getCheckIn(
    challenge: OnChainRef,
    player: string,
    day: number,
  ): Promise<DayResult | null> {
    const referee = await this.connectReferee();
    const { result } = await retryBusy(() =>
      referee.get_check_in({ ...refereeDay(challenge, day), player }),
    );
    return result
      ? { success: result.met, proofHash: hex(result.proof_hash) }
      : null;
  }

  /** Lets the referee record a finished day. Needs no special key. */
  async closeDay(challenge: OnChainRef, day: number): Promise<string> {
    const referee = await this.connectReferee();
    return this.sponsorOrSend(() =>
      referee.close_day(refereeDay(challenge, day)),
    );
  }

  /** Checks in with an account of our own instead of a person's wallet. */
  async checkInAs(
    player: Keypair,
    challenge: OnChainRef,
    day: number,
    { success, proofHash }: DayResult,
  ): Promise<string> {
    const referee = await this.connectReferee();
    return this.sponsor(
      await referee.check_in({
        ...refereeDay(challenge, day),
        player: player.publicKey(),
        met: success,
        proof_hash: bytes(proofHash),
      }),
      player,
    );
  }

  /** Payouts the contract still holds because their transfer failed. */
  async getClaimable(
    contractAddress: string,
    recipient: string,
    token: string,
  ): Promise<bigint> {
    const stakehabit = await this.connect(contractAddress);
    const { result } = await retryBusy(() =>
      stakehabit.get_claimable({ recipient, token }),
    );
    return result;
  }

  /** Records a result with the verifier key, in a contract without referee. */
  async submitResult(
    challenge: OnChainRef,
    input: {
      participant: string;
      day: number;
      success: boolean;
      proofHash: string;
    },
  ): Promise<string> {
    const { participant, day, success } = input;
    const stakehabit = await this.connect(challenge.contractAddress);
    return this.inTurn(async () =>
      send(
        await stakehabit.submit_daily_result({
          id: bytes(challenge.inviteHash),
          participant,
          day,
          success,
          proof_hash: bytes(input.proofHash),
        }),
      ),
    );
  }

  async finalize(challenge: OnChainRef): Promise<string> {
    const stakehabit = await this.connect(challenge.contractAddress);
    const id = bytes(challenge.inviteHash);
    return this.sponsorOrSend(() => stakehabit.finalize_challenge({ id }));
  }

  /** Refunds the creator after the invitation has expired. */
  async refundExpired(challenge: OnChainRef): Promise<string> {
    const stakehabit = await this.connect(challenge.contractAddress);
    const id = bytes(challenge.inviteHash);
    return this.sponsorOrSend(() => stakehabit.cancel_challenge({ id }));
  }

  /** Joins with an account of our own instead of a person's wallet. */
  async joinAs(
    player: Keypair,
    challenge: OnChainRef,
    inviteSecret: string,
  ): Promise<string> {
    const stakehabit = await this.connect(challenge.contractAddress);
    return this.sponsor(
      await stakehabit.join_challenge({
        id: bytes(challenge.inviteHash),
        opponent: player.publicKey(),
        invite_secret: bytes(inviteSecret),
      }),
      player,
    );
  }

  /**
   * Sends a call through the relayer, which uses many accounts, so calls can
   * run at the same time. The player signs only the permission for the call.
   */
  private async sponsor(
    transaction: contract.AssembledTransaction<Result<void>>,
    player?: Keypair,
  ): Promise<string> {
    requireAccepted(transaction);
    if (player) {
      const { signAuthEntry } = contract.basicNodeSigner(
        player,
        NETWORK_PASSPHRASE,
      );
      const address = player.publicKey();
      await transaction.signAuthEntries({ address, signAuthEntry });
    }
    const operation = transaction.built?.operations[0];
    if (operation?.type !== 'invokeHostFunction') {
      throw new Error('Expected a contract call');
    }
    const { hash } = await this.relayer.submitSorobanTransaction({
      func: operation.func.toXdr('base64'),
      auth: (operation.auth ?? []).map((entry) => entry.toXdr('base64')),
    });
    if (!hash) throw new Error('The relayer returned no transaction');
    const { status } = await this.rpc.pollTransaction(hash, { attempts: 20 });
    if (status !== 'SUCCESS') throw new Error(`Transaction ended as ${status}`);
    return hash;
  }

  /**
   * Uses our own account when the relayer fails. That also covers payouts to a
   * frozen recipient, which need more than the relayer's simulation allows.
   */
  private async sponsorOrSend(
    build: () => Promise<contract.AssembledTransaction<Result<void>>>,
  ): Promise<string> {
    try {
      return await this.sponsor(await build());
    } catch (error) {
      if (error instanceof ContractRejected) throw error;
      this.logger.warn(`Sending without the relayer: ${String(error)}`);
      return this.inTurn(async () => send(withPayoutHeadroom(await build())));
    }
  }

  /** Our account needs consecutive sequence numbers, so its calls wait. */
  private inTurn<T>(task: () => Promise<T>): Promise<T> {
    const result = this.queue.then(task);
    this.queue = result.catch(() => undefined);
    return result;
  }

  private connectReferee(): Promise<Referee> {
    return this.connect<Referee>(this.config.refereeContractId);
  }

  private connect<T = StakeHabit>(contractAddress: string): Promise<T> {
    let connection = this.clients.get(contractAddress) as Promise<T> | undefined;
    if (!connection) {
      connection = client<T>(
        contractAddress,
        signer(Keypair.fromSecret(this.config.verifierSecret)),
      );
      connection.catch(() => this.clients.delete(contractAddress));
      this.clients.set(contractAddress, connection);
    }
    return connection;
  }

  /**
   * The Passkeys that control the wallet alone. A rule without a policy needs
   * all of its signers, so each Passkey has a rule of its own.
   */
  async getPasskeys(wallet: string): Promise<WalletPasskey[]> {
    const account = await client<SmartAccountReads>(wallet);
    const count = (await retryBusy(() => account.get_context_rules_count())).result;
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
  const { result } = await retryBusy(() =>
    account.get_context_rule({ context_rule_id: id }),
  );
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

function refereeDay({ contractAddress, inviteHash }: OnChainRef, day: number) {
  return { stakehabit: contractAddress, id: bytes(inviteHash), day };
}

function bytes(hex: string): Uint8Array {
  return Buffer.from(hex, 'hex');
}

function hex(data: Uint8Array): string {
  return Buffer.from(data).toString('hex');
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

function requireAccepted({
  result,
}: contract.AssembledTransaction<Result<void>>): void {
  if (result.isErr()) throw new ContractRejected(result.unwrapErr().message);
}

async function send(
  transaction: contract.AssembledTransaction<Result<void>>,
): Promise<string> {
  requireAccepted(transaction);
  const { getTransactionResponse } = await transaction.signAndSend();
  if (getTransactionResponse?.status !== 'SUCCESS') {
    throw new Error(`Transaction ended as ${getTransactionResponse?.status}`);
  }
  return getTransactionResponse.txHash;
}

function signer(keypair: Keypair): Partial<contract.ClientOptions> {
  return {
    publicKey: keypair.publicKey(),
    ...contract.basicNodeSigner(keypair, NETWORK_PASSPHRASE),
  };
}

function client<T>(
  contractId: string,
  options?: Partial<contract.ClientOptions>,
): Promise<T> {
  return contract.Client.from<T>({
    ...options,
    contractId,
    networkPassphrase: NETWORK_PASSPHRASE,
    rpcUrl: RPC_URL,
  });
}
