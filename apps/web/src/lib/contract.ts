import { contract, rpc } from '@stellar/stellar-sdk';
import { getBalances } from './balances';
import {
  NETWORK_PASSPHRASE,
  RPC_URL,
  TOKENS,
  type TokenCode,
} from './config';
import { bytesToHex, hexToBytes } from './hex';
import { proofHash, type ChainResult } from './score-check';
import { getKit, requireSuccess } from './kit';
import type { Draft, HeldPayout, NewChallenge, SignedDay, Terms } from './api';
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

interface RefereeClient {
  check_in: Call<{
    stakehabit: string;
    id: Uint8Array;
    player: string;
    day: number;
    met: boolean;
    proof_hash: Uint8Array;
  }>;
  close_day: Call<{ stakehabit: string; id: Uint8Array; day: number }>;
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
type Refereed = OnChain & Pick<Terms, 'referee'>;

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

const DAY_OPEN_ATTEMPTS = 8;
const DAY_OPEN_WAIT_MS = 1_500;

function isDayNotOpen({ simulation }: contract.AssembledTransaction<unknown>) {
  return (
    simulation !== undefined &&
    rpc.Api.isSimulationError(simulation) &&
    simulation.error.includes('Error(Contract, #101)')
  );
}

/** Loads the referee's interface early, so signing starts sooner. */
export function prepareSigning(referee: string | null | undefined): void {
  if (referee) void getClient<RefereeClient>(referee).catch(() => undefined);
}

/**
 * Signs the player's own result for an open day. Stellar gets whether the
 * target was met and a salted hash. The number itself goes to our server only.
 */
export async function signDay(
  address: string,
  challenge: Refereed & Pick<Terms, 'dailyTarget'>,
  { day, value }: { day: number; value: number },
  kit = getKit(),
): Promise<{ signed: SignedDay; hash: string } | null> {
  const { referee, contractAddress, inviteHash, dailyTarget } = challenge;
  if (!referee) return null;
  const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
  const proof = await proofHash(inviteHash, address, day, value, salt);
  const client = await getClient<RefereeClient>(referee);
  const build = () =>
    client.check_in({
      stakehabit: contractAddress,
      id: hexToBytes(inviteHash),
      player: address,
      day,
      met: value >= dailyTarget,
      proof_hash: hexToBytes(proof),
    });
  let transaction = await build();
  // The clock of Stellar is some seconds behind, so a day opens there later.
  // Waiting here comes before the Passkey prompt.
  for (let i = 0; i < DAY_OPEN_ATTEMPTS && isDayNotOpen(transaction); i++) {
    await new Promise((resolve) => setTimeout(resolve, DAY_OPEN_WAIT_MS));
    transaction = await build();
  }
  const hash = await submit(Promise.resolve(transaction), kit);
  return { signed: { day, salt }, hash };
}

/** Whether the referee refuses to change a day that is over. Sends nothing. */
export async function refusesLateSignature(
  address: string,
  { referee, contractAddress, inviteHash }: Refereed,
  day: number,
): Promise<boolean> {
  if (!referee) return false;
  const client = await getClient<RefereeClient>(referee);
  const { result } = await client.check_in({
    stakehabit: contractAddress,
    id: hexToBytes(inviteHash),
    player: address,
    day,
    met: true,
    proof_hash: new Uint8Array(32),
  });
  return (result as contract.Result<void>).isErr();
}

/** Has the referee count what both players signed. Anyone can do this. */
export async function closeDay(challenge: Refereed, day: number): Promise<void> {
  const { referee, contractAddress, inviteHash } = challenge;
  if (!referee) return;
  const client = await getClient<RefereeClient>(referee);
  try {
    await submit(
      client.close_day({ stakehabit: contractAddress, id: hexToBytes(inviteHash), day }),
    );
  } catch (cause) {
    // Somebody else, usually our server, was faster.
    if (!String(cause).includes('Error(Contract, #18)')) throw cause;
  }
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
