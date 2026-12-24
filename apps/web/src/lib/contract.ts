import { contract } from '@stellar/stellar-sdk';
import { getBalances } from './balances';
import {
  NETWORK_PASSPHRASE,
  RPC_URL,
  TOKENS,
  type TokenCode,
} from './config';
import { hexToBytes } from './hex';
import { getKit, requireSuccess } from './kit';
import type { HeldPayout, NewChallenge, Terms } from './api';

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
}

const clients = new Map<string, Promise<StakeHabitClient>>();

function getClient(contractId: string): Promise<StakeHabitClient> {
  let client = clients.get(contractId);
  if (!client) {
    client = contract.Client.from<StakeHabitClient>({
      contractId,
      networkPassphrase: NETWORK_PASSPHRASE,
      rpcUrl: RPC_URL,
    });
    client.catch(() => clients.delete(contractId));
    clients.set(contractId, client);
  }
  return client;
}

async function submit(
  transaction: Promise<contract.AssembledTransaction<unknown>>,
): Promise<string> {
  return requireSuccess(await getKit().signAndSubmit(await transaction));
}

/** Checked before the Passkey prompt, so nobody signs a call that must fail. */
async function requireBalance(address: string, token: TokenCode, stake: bigint) {
  const balances = await getBalances(address);
  if (balances[token] < stake) {
    throw new Error(
      `Your wallet does not have enough ${token} for this stake. Add ${token} in Wallet first.`,
    );
  }
}

export async function createChallenge(
  address: string,
  input: NewChallenge,
  draft: { termsHash: string; contractAddress: string },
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
  );
}

type OnChain = Pick<Terms, 'contractAddress' | 'inviteHash'>;

function target({ contractAddress, inviteHash }: OnChain) {
  return { id: hexToBytes(inviteHash), client: getClient(contractAddress) };
}

export async function joinChallenge(
  address: string,
  terms: Terms,
  secret: Uint8Array,
): Promise<string> {
  const { id, client } = target(terms);
  await requireBalance(address, terms.token, BigInt(terms.stakeAmount));
  return submit(
    (await client).join_challenge({
      id,
      opponent: address,
      invite_secret: secret,
    }),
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
