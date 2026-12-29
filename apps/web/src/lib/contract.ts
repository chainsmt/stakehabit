import { contract, rpc } from '@stellar/stellar-sdk';
import { getBalances } from './balances';
import {
  NETWORK_PASSPHRASE,
  RPC_URL,
  TOKENS,
  type TokenCode,
} from './config';
import { bytesToHex, hexToBytes } from './hex';
import type { ChainResult } from './score-check';
import { getKit, requireSuccess } from './kit';
import type { Draft, HeldPayout, NewChallenge, Terms } from './api';
import { t } from './language';
import { patient } from './patient-rpc';

type Call<A> = (args: A) => Promise<contract.AssembledTransaction<unknown>>;

interface StakeHabitClient {
  create_challenge: Call<{ creator: string; params: object }>;
  join_challenge: Call<{
    id: Uint8Array;
    opponent: string;
    invite_secret: Uint8Array;
  }>;
  cancel_challenge: Call<{ id: Uint8Array }>;
  finalize_challenge: Call<{ id: Uint8Array }>;
  claim: Call<{ recipient: string; token: string }>;
  get_challenge: Call<{ id: Uint8Array }>;
  get_result: Call<{ id: Uint8Array; participant: string; day: number }>;
}

interface TokenClient {
  transfer: Call<{ from: string; to: string; amount: bigint }>;
}

const clients = new Map<string, Promise<unknown>>();

function getClient<T = StakeHabitClient>(contractId: string): Promise<T> {
  let client = clients.get(contractId) as Promise<T> | undefined;
  if (!client) {
    client = contract.Client.from<T>({
      contractId,
      networkPassphrase: NETWORK_PASSPHRASE,
      rpcUrl: RPC_URL,
      server: patient(new rpc.Server(RPC_URL)),
    });
    client.catch(() => clients.delete(contractId));
    clients.set(contractId, client);
  }
  return client;
}

async function submit(
  transaction: Promise<contract.AssembledTransaction<unknown>>,
  kit = getKit(),
): Promise<string> {
  return requireSuccess(await kit.signAndSubmit(await transaction));
}

/** Checked before the Passkey prompt, so nobody signs a call that must fail. */
async function requireBalance(address: string, token: TokenCode, stake: bigint) {
  const balances = await getBalances(address);
  if (balances[token] < stake) {
    throw new Error(
      t(
        `Your wallet does not have enough ${token} for this. Add ${token} in Wallet first.`,
        `Cüzdanında bunun için yeterli ${token} yok. Önce Cüzdan bölümünden ${token} ekle.`,
      ),
    );
  }
}

export async function createChallenge(
  address: string,
  input: NewChallenge,
  draft: Draft,
  kit = getKit(),
): Promise<string> {
  const stake = BigInt(input.stakeAmount);
  await requireBalance(address, input.token, stake);
  const client = await getClient(draft.contractAddress);
  return submit(
    client.create_challenge({
      creator: address,
      params: {
        token: TOKENS[input.token].contract,
        stake_amount: stake,
        daily_target: BigInt(input.dailyTarget),
        duration_days: input.durationDays,
        verification: 0,
        utc_offset_seconds: input.utcOffsetSeconds,
        terms_hash: hexToBytes(draft.termsHash),
        invite_hash: hexToBytes(input.inviteHash),
      },
    }),
    kit,
  );
}

type OnChain = Pick<Terms, 'contractAddress' | 'inviteHash'>;

function target({ contractAddress, inviteHash }: OnChain) {
  return { id: hexToBytes(inviteHash), client: getClient(contractAddress) };
}

/** One day's result, read from Stellar without our API. */
export async function readResult(
  challenge: OnChain,
  participant: string,
  day: number,
): Promise<ChainResult | null> {
  const { id, client } = target(challenge);
  const { result } = await (await client).get_result({ id, participant, day });
  const found = result as { success: boolean; proof_hash: Uint8Array } | undefined;
  return found
    ? { success: found.success, proofHash: bytesToHex(found.proof_hash) }
    : null;
}

export async function readTarget(challenge: OnChain): Promise<bigint> {
  const { id, client } = target(challenge);
  const { result } = await (await client).get_challenge({ id });
  const { params } = (result as contract.Ok<{ params: { daily_target: bigint } }>).unwrap();
  return BigInt(params.daily_target);
}

/** Whether the contract refuses to pay out now. Sends no transaction. */
export async function refusesPayout(challenge: OnChain): Promise<boolean> {
  const { id, client } = target(challenge);
  const { result } = await (await client).finalize_challenge({ id });
  return (result as contract.Result<void>).isErr();
}

export async function joinChallenge(
  address: string,
  terms: Terms,
  secret: Uint8Array,
  kit = getKit(),
): Promise<string> {
  const { id, client } = target(terms);
  await requireBalance(address, terms.token, BigInt(terms.stakeAmount));
  return submit(
    (await client).join_challenge({
      id,
      opponent: address,
      invite_secret: secret,
    }),
    kit,
  );
}

export async function cancelChallenge(challenge: OnChain): Promise<string> {
  const { id, client } = target(challenge);
  return submit((await client).cancel_challenge({ id }));
}

export async function finalizeChallenge(challenge: OnChain): Promise<string> {
  const { id, client } = target(challenge);
  return submit((await client).finalize_challenge({ id }));
}

export async function claimPayout(
  address: string,
  { contractAddress, token }: HeldPayout,
): Promise<string> {
  const client = await getClient(contractAddress);
  return submit(
    client.claim({ recipient: address, token: TOKENS[token].contract }),
  );
}

/** Token contract errors that depend on the recipient, by code. */
const getRecipientErrors = (): Record<string, string> => ({
  6: t('This address does not exist on Stellar yet.', "Bu adres Stellar'da henüz yok."),
  11: t('This address is not allowed to receive this currency.', 'Bu adresin bu para birimini almasına izin yok.'),
  13: t('This address has not been set up to receive this currency.', 'Bu adres bu para birimini almaya hazır değil.'),
});

export async function sendTokens(
  address: string,
  { token, to, amount }: { token: TokenCode; to: string; amount: bigint },
): Promise<string> {
  await requireBalance(address, token, amount);
  const client = await getClient<TokenClient>(TOKENS[token].contract);
  try {
    return await submit(client.transfer({ from: address, to, amount }));
  } catch (cause) {
    const code = /Error\(Contract, #(\d+)\)/.exec(String(cause))?.[1];
    const message = getRecipientErrors()[code ?? ''];
    throw message ? new Error(message) : cause;
  }
}
