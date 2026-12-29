/**
 * Plays a whole challenge on Stellar Testnet with new accounts and new copies
 * of both contracts, and tries to break its rules on the way. Needs no keys, no
 * database, and no configuration.
 */
import { contract, scValToNative, type Keypair } from '@stellar/stellar-sdk';
import { randomBytes } from 'node:crypto';
import {
  deploy,
  deployReferee,
  newAccount,
  options,
  REFEREE_HASH,
  server,
  sha256,
  WASM_HASH,
  XLM,
} from './testnet.ts';

const LIVE = 'CAHPAJBX6VBHZBQPNSDZPN3OPLYZQMDE5UKG22D2U5ZOSNM5SKH4JOOB';
const LIVE_REFEREE =
  'CA5RJM7ITCJZHLZFENBPD7X53YGBMMMHNTENIWPCERSURLLX6DQQ3WZO';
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
  set_verifier: Call<{ verifier: string }, void>;
  finalize_challenge: Call<{ id: Buffer }>;
  get_challenge: Call<{ id: Buffer }, contract.Result<OnChain>>;
}
interface Day {
  stakehabit: string;
  id: Buffer;
  day: number;
}
interface Referee {
  check_in: Call<Day & { player: string; met: boolean; proof_hash: Buffer }>;
  close_day: Call<Day>;
}
interface Token {
  balance: Call<{ id: string }, bigint>;
}

/** From contracts/stakehabit/src/error.rs and contracts/referee/src/lib.rs. */
const ERRORS = {
  InvalidStatus: 10,
  InvalidInvite: 12,
  SameParticipant: 13,
  NotParticipant: 14,
  DayNotClosed: 16,
  ResultExists: 18,
  NotFinalizable: 19,
  DayNotOpen: 101,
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

/**
 * The simulation names everybody who has to authorize the call. Here that is
 * the referee contract, and no key can sign for a contract.
 */
async function refuseKey(
  label: string,
  call: Promise<contract.AssembledTransaction<unknown>>,
) {
  refusals.expected++;
  const transaction = await call;
  const missing = transaction.needsNonInvokerSigningBy({
    includeAlreadySigned: true,
  });
  if (missing.length !== 1 || missing[0] !== refereeId) {
    console.log(`  ACCEPTED ${label}. This is a bug.`);
    return;
  }
  refusals.seen++;
  console.log(`  refused  ${label} (only the referee contract can)`);
}

async function waitUntil(timestamp: bigint, what: string) {
  const ms = Number(timestamp) * 1000 - Date.now() + 6_000;
  if (ms <= 0) return;
  console.log(`  waiting  ${Math.ceil(ms / 1000)} seconds for ${what}`);
  await new Promise((resolve) => setTimeout(resolve, ms));
}

const xlm = (amount: bigint) => `${Number(amount) / 1e7} XLM`;

step('1. The code');
for (const [name, hash, address] of [
  ['stakehabit', WASM_HASH, LIVE],
  ['referee', REFEREE_HASH, LIVE_REFEREE],
] as const) {
  const live = sha256(await server.getContractWasmByContractId(address));
  console.log(`  ${`contracts/${name}.wasm`.padEnd(26)} ${hash}`);
  console.log(`  ${'live contract'.padEnd(26)} ${live}`);
  if (live !== hash) throw new Error(`The live ${name} runs other code`);
}
console.log('  Both live contracts run the code in this repository.');
const { storage } = await server.getContractInstance(LIVE);
const settings = new Map(
  storage?.map(({ key, val }) => [String(scValToNative(key)), val]),
);
for (const role of ['Verifier', 'Admin']) {
  const value = settings.get(role);
  if (!value || scValToNative(value) !== LIVE_REFEREE) {
    throw new Error(`The live ${role} is not the referee contract`);
  }
}
console.log('  The live referee is the only verifier and admin, so no key is.');

step('2. New accounts and new contracts');
const [ada, deniz, eve, ourServer] = (await Promise.all([
  newAccount(),
  newAccount(),
  newAccount(),
  newAccount(),
])) as [Keypair, Keypair, Keypair, Keypair];
const refereeId = await deployReferee(eve);
const contractId = await deploy(eve, refereeId, {
  day_seconds: BigInt(DAY_SECONDS),
  invite_seconds: 600n,
  grace_seconds: 600n,
});
console.log(`  A day lasts ${DAY_SECONDS} seconds here instead of 24 hours.`);
console.log(`  ${EXPLORER}/contract/${contractId}`);
console.log(`  ${EXPLORER}/contract/${refereeId} (referee)`);

const as = (player: Keypair) =>
  contract.Client.from<StakeHabit>({ ...options(player), contractId });
const asPlayer = (player: Keypair) =>
  contract.Client.from<Referee>({ ...options(player), contractId: refereeId });
const [byAda, byDeniz, byEve, byServer] = await Promise.all([
  as(ada),
  as(deniz),
  as(eve),
  as(ourServer),
]);
const [adaSigns, denizSigns, eveSigns] = await Promise.all([
  asPlayer(ada),
  asPlayer(deniz),
  asPlayer(eve),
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
const onDay = (day: number) => ({ stakehabit: contractId, id, day });
const sign = (by: Referee, player: Keypair, day: number, met: boolean) =>
  by.check_in({
    ...onDay(day),
    player: player.publicKey(),
    met,
    proof_hash: randomBytes(32),
  });
const bothSign = async (day: number, denizMet: boolean) => {
  const label = `Day ${day + 1}:`;
  await Promise.all([
    send(`${label} Ada signs "met"`, sign(adaSigns, ada, day, true)),
    send(
      `${label} Deniz signs "${denizMet ? 'met' : 'missed'}"`,
      sign(denizSigns, deniz, day, denizMet),
    ),
  ]);
};

step('4. The players sign their days');
await refuse(
  'Deniz asks for the payout early',
  'NotFinalizable',
  byDeniz.finalize_challenge({ id }),
);
await waitUntil(challenge.start_timestamp, 'day 1 to start');
await bothSign(0, true);
await refuse(
  'Eve signs in a duel that is not hers',
  'NotParticipant',
  sign(eveSigns, eve, 0, true),
);
await refuse(
  'Eve has day 1 counted before it ends',
  'DayNotClosed',
  eveSigns.close_day(onDay(0)),
);
await waitUntil(
  challenge.start_timestamp + BigInt(DAY_SECONDS),
  'day 1 to end',
);
await bothSign(1, false);
await refuse(
  'Deniz signs day 1 again after it ended',
  'DayNotOpen',
  sign(denizSigns, deniz, 0, true),
);
await refuseKey(
  'Our server writes a result itself',
  byServer.submit_daily_result({
    id,
    participant: deniz.publicKey(),
    day: 0,
    success: false,
    proof_hash: randomBytes(32),
  }),
);
await refuseKey(
  'Our server makes itself the referee',
  byServer.set_verifier({ verifier: ourServer.publicKey() }),
);
// Eve pays the fee. The results are still the ones that the players signed.
await send('Eve has day 1 counted', eveSigns.close_day(onDay(0)));
await refuse(
  'Eve has it counted twice',
  'ResultExists',
  eveSigns.close_day(onDay(0)),
);
await waitUntil(challenge.end_timestamp, 'day 2 to end');
await send('Eve has day 2 counted', eveSigns.close_day(onDay(1)));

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
