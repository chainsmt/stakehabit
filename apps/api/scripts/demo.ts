/**
 * Plays a whole challenge on Stellar Testnet with new accounts and a new copy
 * of the contract, and tries to break its rules on the way. Needs no keys, no
 * database, and no configuration.
 */
import { contract, type Keypair } from '@stellar/stellar-sdk';
import { randomBytes } from 'node:crypto';
import {
  deploy,
  newAccount,
  options,
  server,
  sha256,
  WASM_HASH,
  XLM,
} from './testnet.ts';

const LIVE = 'CAF3LJLV5IUDLTUPNFZEC6IQXBNSZU5NWD52NIVSC5MFSXBF6XLDW7WM';
const EXPLORER = 'https://stellar.expert/explorer/testnet';
const DAY_SECONDS = 20;
const DAYS = 2;
const STAKE = 100_000_000n;

type Result = contract.Result<unknown>;
type Call<A, R = Result> = (
  args: A,
) => Promise<contract.AssembledTransaction<R>>;
interface OnChain {
  start_timestamp: bigint;
  end_timestamp: bigint;
  creator_score: number;
  opponent_score: number;
}
interface StakeHabit {
  create_challenge: Call<{ creator: string; params: object }>;
  join_challenge: Call<{
    id: Buffer;
    opponent: string;
    invite_secret: Buffer;
  }>;
  submit_daily_result: Call<{
    id: Buffer;
    participant: string;
    day: number;
    success: boolean;
    proof_hash: Buffer;
  }>;
  finalize_challenge: Call<{ id: Buffer }>;
  get_challenge: Call<{ id: Buffer }, contract.Result<OnChain>>;
}
interface Token {
  balance: Call<{ id: string }, bigint>;
}

/** From contracts/stakehabit/src/error.rs. */
const ERRORS = {
  InvalidStatus: 10,
  InvalidInvite: 12,
  SameParticipant: 13,
  NotParticipant: 14,
  DayNotClosed: 16,
  ResultExists: 18,
  NotFinalizable: 19,
};

const refusals = { expected: 0, seen: 0 };

function step(title: string) {
  console.log(`\n${title}`);
}

async function send(
  label: string,
  call: Promise<contract.AssembledTransaction<Result>>,
) {
  const transaction = await call;
  if (transaction.result.isErr()) {
    throw new Error(`${label}: ${transaction.result.unwrapErr().message}`);
  }
  const { getTransactionResponse } = await transaction.signAndSend();
  if (getTransactionResponse?.status !== 'SUCCESS') {
    throw new Error(`${label} ended as ${getTransactionResponse?.status}`);
  }
  console.log(`  done     ${label}`);
  console.log(`           ${EXPLORER}/tx/${getTransactionResponse.txHash}`);
}

/** The network runs the call against the contract, which has to refuse it. */
async function refuse(
  label: string,
  reason: keyof typeof ERRORS,
  call: Promise<contract.AssembledTransaction<Result>>,
) {
  refusals.expected++;
  const { result, simulation } = await call;
  if (result.isOk()) {
    console.log(`  ACCEPTED ${label}. This is a bug.`);
    return;
  }
  const { error = '' } = simulation as { error?: string };
  if (!error.includes(`Error(Contract, #${ERRORS[reason]})`)) {
    console.log(`  WRONG    ${label}: expected ${reason}, got ${error}`);
    return;
  }
  refusals.seen++;
  console.log(`  refused  ${label} (${reason})`);
}

async function waitUntil(timestamp: bigint, what: string) {
  const ms = Number(timestamp) * 1000 - Date.now() + 6_000;
  if (ms <= 0) return;
  console.log(`  waiting  ${Math.ceil(ms / 1000)} seconds for ${what}`);
  await new Promise((resolve) => setTimeout(resolve, ms));
}

const xlm = (amount: bigint) => `${Number(amount) / 1e7} XLM`;

step('1. The code');
const live = sha256(await server.getContractWasmByContractId(LIVE));
console.log(`  contracts/stakehabit.wasm  ${WASM_HASH}`);
console.log(`  live contract              ${live}`);
if (live !== WASM_HASH) throw new Error('The live contract runs other code');
console.log('  Both are the same.');

step('2. New accounts and a new contract');
const [ada, deniz, eve, verifier] = (await Promise.all([
  newAccount(),
  newAccount(),
  newAccount(),
  newAccount(),
])) as [Keypair, Keypair, Keypair, Keypair];
const contractId = await deploy(eve, verifier.publicKey(), {
  day_seconds: BigInt(DAY_SECONDS),
  invite_seconds: 600n,
  grace_seconds: 600n,
});
console.log(`  A day lasts ${DAY_SECONDS} seconds here instead of 24 hours.`);
console.log(`  ${EXPLORER}/contract/${contractId}`);

const as = (player: Keypair) =>
  contract.Client.from<StakeHabit>({ ...options(player), contractId });
const [byAda, byDeniz, byEve, byVerifier] = await Promise.all([
  as(ada),
  as(deniz),
  as(eve),
  as(verifier),
]);
const token = await contract.Client.from<Token>({
  ...options(ada),
  contractId: XLM,
});
const balance = async (id: string) => (await token.balance({ id })).result;

step('3. Ada challenges Deniz');
const secret = randomBytes(32);
const id = Buffer.from(sha256(secret), 'hex');
await send(
  `Ada stakes ${xlm(STAKE)}`,
  byAda.create_challenge({
    creator: ada.publicKey(),
    params: {
      token: XLM,
      stake_amount: STAKE,
      daily_target: 20n,
      duration_days: DAYS,
      verification: 0,
      utc_offset_seconds: 0,
      terms_hash: randomBytes(32),
      invite_hash: id,
    },
  }),
);
await refuse(
  'Eve joins without the invitation',
  'InvalidInvite',
  byEve.join_challenge({
    id,
    opponent: eve.publicKey(),
    invite_secret: randomBytes(32),
  }),
);
await refuse(
  'Ada plays against herself',
  'SameParticipant',
  byAda.join_challenge({
    id,
    opponent: ada.publicKey(),
    invite_secret: secret,
  }),
);
await send(
  `Deniz joins with ${xlm(STAKE)}`,
  byDeniz.join_challenge({
    id,
    opponent: deniz.publicKey(),
    invite_secret: secret,
  }),
);
await refuse(
  'Eve joins a full challenge',
  'InvalidStatus',
  byEve.join_challenge({
    id,
    opponent: eve.publicKey(),
    invite_secret: secret,
  }),
);
console.log(`  The contract holds ${xlm(await balance(contractId))}.`);

const challenge = (await byAda.get_challenge({ id })).result.unwrap();
const report = (player: Keypair, day: number, success: boolean) =>
  byVerifier.submit_daily_result({
    id,
    participant: player.publicKey(),
    day,
    success,
    proof_hash: randomBytes(32),
  });

step('4. The days pass');
await refuse(
  'The server reports the last day before it ends',
  'DayNotClosed',
  report(ada, DAYS - 1, true),
);
await refuse(
  'Deniz asks for the payout early',
  'NotFinalizable',
  byDeniz.finalize_challenge({ id }),
);
await waitUntil(
  challenge.start_timestamp + BigInt(DAY_SECONDS),
  'day 1 to end',
);
await send('Day 1: Ada met the target', report(ada, 0, true));
await send('Day 1: Deniz met the target', report(deniz, 0, true));
await refuse(
  'The server changes a recorded result',
  'ResultExists',
  report(deniz, 0, false),
);
await refuse(
  'The server gives Eve a score',
  'NotParticipant',
  report(eve, 0, true),
);
await waitUntil(challenge.end_timestamp, 'day 2 to end');
await send('Day 2: Ada met the target', report(ada, 1, true));
await send('Day 2: Deniz missed it', report(deniz, 1, false));

step('5. The payout');
const before = await balance(ada.publicKey());
// Eve signs and pays the fee. She still cannot choose who gets the pool.
await send('Eve settles the challenge', byEve.finalize_challenge({ id }));
const paid = (await balance(ada.publicKey())) - before;
await refuse(
  'Eve settles it twice',
  'InvalidStatus',
  byEve.finalize_challenge({ id }),
);
const { creator_score, opponent_score } = (
  await byAda.get_challenge({ id })
).result.unwrap();
const left = await balance(contractId);
console.log(`\nAda won ${creator_score} to ${opponent_score}.`);
console.log(`Ada received ${xlm(paid)}. The contract holds ${xlm(left)}.`);
console.log(`${refusals.seen} of ${refusals.expected} attempts refused.`);
if (
  paid !== 2n * STAKE ||
  left !== 0n ||
  refusals.seen !== refusals.expected
) {
  process.exitCode = 1;
}
