import { rpc, scValToNative, xdr } from '@stellar/stellar-sdk';
import { MemoryStorage, type SmartAccountKit } from 'smart-account-kit';
import { api, ApiError, showcaseApi, type Challenge } from './api';
import { getBalances } from './balances';
import { RPC_URL, TOKENS } from './config';
import {
  createChallenge,
  joinChallenge,
  readResult,
  readTarget,
  refusesPayout,
} from './contract';
import { hexToBytes } from './hex';
import { createInviteSecret } from './invite';
import { createKit, requireSuccess } from './kit';
import { t } from './language';
import { checkScore } from './score-check';
import { createSoftwarePasskey } from './software-passkey';

export const PLAYERS = ['Ada', 'Deniz'] as const;
type Player = (typeof PLAYERS)[number];

/** What each of them reports. The target is 20, so Deniz misses day 2. */
export const PLAN: Record<Player, number[]> = {
  Ada: [22, 25, 21],
  Deniz: [24, 8, 20],
};

export const STEPS = ['wallets', 'money', 'stakes', 'days', 'payout', 'check'] as const;
export type Step = (typeof STEPS)[number];

export interface Row {
  id: string;
  step: Step;
  text: string;
  /** Transaction on Stellar. */
  hash?: string;
}

export interface ShowcaseState {
  step: Step | 'done';
  rows: Row[];
  /** XLM in each wallet, read from Stellar. */
  balances: Partial<Record<Player, bigint>>;
  challenge: Challenge | null;
  /** Server time minus the time of this device, in milliseconds. */
  clockOffset: number;
}

export const initialState: ShowcaseState = {
  step: 'wallets',
  rows: [],
  balances: {},
  challenge: null,
  clockOffset: 0,
};

interface Wallet {
  name: Player;
  address: string;
  kit: SmartAccountKit;
  token: string;
}

const POLL_MS = 2_500;
/** Check-ins of a day, after its start. */
const CHECK_IN_DELAY_MS: Record<Player, number> = { Ada: 2_000, Deniz: 6_000 };
/** The payout normally takes half a minute after the last day. */
const GIVE_UP_MS = 6 * 60_000;

/**
 * Plays a whole challenge between two new wallets. Everything is real: the
 * smart accounts, the sponsored transactions, the sessions, the check-ins, and
 * the server job that records the results. Only the two people are scripted.
 */
export async function runShowcase(
  update: (change: (state: ShowcaseState) => ShowcaseState) => void,
  signal: AbortSignal,
): Promise<void> {
  const set = (change: Partial<ShowcaseState>) =>
    update((state) => ({ ...state, ...change }));
  const add = (row: Row) =>
    update((state) =>
      state.rows.some(({ id }) => id === row.id)
        ? state
        : { ...state, rows: [...state.rows, row] },
    );
  const wait = (ms: number) => pause(ms, signal);
  const attempt = <T>(action: () => Promise<T>) => retry(action, signal);

  const firstLedger = attempt(async () => (await server.getLatestLedger()).sequence);

  // 1. Two wallets, each with a Passkey of its own.
  const open = async (name: Player): Promise<Wallet> => {
    const { passkey, kit, address } = await attempt(async () => {
      const passkey = await createSoftwarePasskey();
      const kit = createKit({ storage: new MemoryStorage(), webAuthn: passkey });
      const wallet = await kit.createWallet('StakeHabit', name, { autoSubmit: true });
      const hash = requireSuccess(wallet.submitResult);
      add({
        id: `wallet-${name}`,
        step: 'wallets',
        text: t(`${name}'s smart account is on Stellar`, `${name} için akıllı hesap Stellar'da açıldı`),
        hash,
      });
      return { passkey, kit, address: wallet.contractId };
    });
    const { token } = await attempt(async () => {
      const { nonce } = await api.nonce();
      const response = await passkey.startAuthentication({
        optionsJSON: { challenge: nonce },
      });
      return showcaseApi.signIn({ address, nonce, name, response });
    });
    add({
      id: `session-${name}`,
      step: 'wallets',
      text: t(`${name} signed in to our server with the Passkey`, `${name} sunucumuza Passkey ile giriş yaptı`),
    });
    return { name, address, kit, token };
  };
  const [ada, deniz] = await Promise.all([open('Ada'), open('Deniz')]);

  // 2. Test money from Stellar's faucet.
  const showBalances = async () => {
    const [a, d] = await Promise.all(
      [ada, deniz].map(({ address }) => getBalances(address)),
    );
    set({ balances: { Ada: a!.XLM, Deniz: d!.XLM } });
  };
  set({ step: 'money' });
  await Promise.all(
    [ada, deniz].map(({ name, kit }) =>
      attempt(async () => {
        const hash = requireSuccess(await kit.fundWallet(TOKENS.XLM.contract));
        add({
          id: `money-${name}`,
          step: 'money',
          text: t(`${name} received free test XLM`, `${name} ücretsiz test XLM aldı`),
          hash,
        });
      }),
    ),
  );
  await attempt(showBalances);

  // 3. Both stakes go into the contract.
  set({ step: 'stakes' });
  const invite = await createInviteSecret();
  const { draft, input, now } = await attempt(() =>
    showcaseApi.start(ada.token, invite.hash),
  );
  const clockOffset = Date.parse(now) - Date.now();
  set({ clockOffset });
  const load = async () => {
    const challenge = await showcaseApi.challenge(ada.token, draft.id);
    set({ challenge });
    return challenge;
  };
  const events = {
    contractId: draft.contractAddress,
    inviteHash: invite.hash,
    startLedger: await firstLedger,
    names: { [ada.address]: ada.name, [deniz.address]: deniz.name },
  };
  const showEvents = async () => (await readEvents(events)).forEach(add);

  await attempt(async () => {
    // An earlier attempt may have reached Stellar without an answer.
    if ((await load()).status === 'draft') {
      await createChallenge(ada.address, input, draft, ada.kit);
    }
  });
  await attempt(showEvents);
  await attempt(async () => {
    const challenge = await load();
    if (challenge.status === 'draft') throw new Error('Not on Stellar yet');
    if (challenge.status === 'open') {
      await joinChallenge(deniz.address, challenge, hexToBytes(invite.secret), deniz.kit);
    }
  });
  let challenge = await attempt(async () => {
    const loaded = await load();
    if (!loaded.startAt) throw new Error('Not on Stellar yet');
    return loaded;
  });
  await attempt(showEvents);
  await attempt(showBalances);

  // 4. The days. The visits below also wake the job that records results.
  set({ step: 'days' });
  void attempt(async () => {
    if (!(await refusesPayout(challenge))) return;
    add({
      id: 'refused',
      step: 'days',
      text: t(
        'We ask the contract to pay out early, and it refuses',
        'Sözleşmeden erken ödeme istiyoruz, reddediyor',
      ),
    });
  }).catch(() => {
    // Only an extra. The challenge goes on without it.
  });
  const start = Date.parse(challenge.startAt!) - clockOffset;
  const end = Date.parse(challenge.endAt!) - clockOffset;
  const day = (end - start) / challenge.durationDays;
  const checkIns = [ada, deniz].map(async ({ name, token }) => {
    for (const [index, value] of PLAN[name].entries()) {
      await wait(start + index * day + CHECK_IN_DELAY_MS[name] - Date.now());
      try {
        await attempt(() => showcaseApi.checkIn(token, draft.id, value));
      } catch (error) {
        // The day counts as missed, as it would for a person.
        console.error(`${name} could not check in`, error);
        continue;
      }
      add({
        id: `checkin-${name}-${index}`,
        step: 'days',
        text: t(
          `Day ${index + 1}: ${name} reports ${value} pages`,
          `${index + 1}. gün: ${name} ${value} sayfa yazdı`,
        ),
      });
    }
  });
  // Handled here, so that a stopped run does not report them as unhandled.
  const allCheckIns = Promise.allSettled(checkIns);

  // 5. The server job records the last day and calls for the payout.
  while (challenge.status !== 'settled') {
    signal.throwIfAborted();
    if (Date.now() > end + GIVE_UP_MS) {
      throw new Error(
        t(
          'The payout is taking longer than usual. The stakes are safe in the contract, and the server keeps trying.',
          'Ödeme her zamankinden uzun sürüyor. Para sözleşmede güvende ve sunucu denemeye devam ediyor.',
        ),
      );
    }
    await wait(POLL_MS);
    if (Date.now() > end) set({ step: 'payout' });
    [challenge] = await attempt(() => Promise.all([load(), showEvents()]));
  }
  await allCheckIns;
  set({ step: 'payout' });
  await attempt(async () => {
    const rows = await readEvents(events);
    rows.forEach(add);
    if (!rows.some(({ step }) => step === 'payout')) {
      throw new Error('The payout event is not visible yet');
    }
  });
  await attempt(showBalances);

  // 6. This browser compares the page with Stellar.
  set({ step: 'check' });
  const { matching, wrong } = await attempt(async () => {
    const target = await readTarget(challenge);
    return checkScore(challenge, target, (address, index) =>
      readResult(challenge, address, index),
    );
  });
  add({
    id: 'check',
    step: 'check',
    text:
      wrong.length > 0
        ? t(`These results differ from Stellar: ${wrong.join('; ')}`, `Stellar ile uyuşmayan sonuçlar: ${wrong.join('; ')}`)
        : t(
            `${matching} of ${matching} results on this page match Stellar`,
            `Bu sayfadaki ${matching} sonucun ${matching} tanesi Stellar ile uyuşuyor`,
          ),
  });
  set({ step: 'done' });
}

const server = new rpc.Server(RPC_URL);

/** The challenge's own events, straight from Stellar instead of our server. */
async function readEvents({
  contractId,
  inviteHash,
  startLedger,
  names,
}: {
  contractId: string;
  inviteHash: string;
  startLedger: number;
  names: Record<string, string>;
}): Promise<Row[]> {
  const id = xdr.ScVal.scvBytes(hexToBytes(inviteHash)).toXdr('base64');
  const { events } = await server.getEvents({
    startLedger,
    filters: [
      {
        type: 'contract',
        contractIds: [contractId],
        // Some events also name a player in a third topic.
        topics: [
          ['*', id],
          ['*', id, '*'],
        ],
      },
    ],
    limit: 100,
  });
  return events.flatMap(({ id, topic, value, txHash }) => {
    const [type, , actor] = topic.map((entry) => scValToNative(entry) as unknown);
    const row = describe(String(type), names[String(actor)] ?? '', scValToNative(value), names);
    return row ? [{ ...row, id, hash: txHash }] : [];
  });
}

function describe(
  type: string,
  name: string,
  value: unknown,
  names: Record<string, string>,
): Pick<Row, 'step' | 'text'> | null {
  switch (type) {
    case 'challenge_created':
      return {
        step: 'stakes',
        text: t(`${name} stakes 10 XLM in the contract`, `${name} sözleşmeye 10 XLM yatırdı`),
      };
    case 'challenge_joined':
      return {
        step: 'stakes',
        text: t(`${name} accepts with the invitation and stakes 10 XLM`, `${name} davetle katıldı ve 10 XLM yatırdı`),
      };
    case 'result_submitted': {
      const { day, success } = value as { day: number; success: boolean };
      return {
        step: 'days',
        text: t(
          `Day ${day + 1} recorded for ${name}: ${success ? 'met' : 'missed'}`,
          `${day + 1}. gün ${name} için kaydedildi: ${success ? 'tuttu' : 'kaçtı'}`,
        ),
      };
    }
    case 'challenge_settled': {
      const { winner } = value as { winner?: string | null };
      const paid = winner && names[winner];
      return {
        step: 'payout',
        text: paid
          ? t(`The contract pays 20 XLM to ${paid}`, `Sözleşme 20 XLM ödedi, alan: ${paid}`)
          : t('A tie. The contract returns both stakes', 'Berabere. Sözleşme iki tarafın parasını geri verdi'),
      };
    }
    default:
      return null;
  }
}

function pause(ms: number, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      reject(signal.reason as Error);
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop);
      resolve();
    }, Math.max(0, ms));
    signal.addEventListener('abort', stop, { once: true });
  });
}

const ATTEMPTS = 5;

/** Public Testnet nodes are sometimes busy or a few seconds behind. */
async function retry<T>(action: () => Promise<T>, signal: AbortSignal): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    signal.throwIfAborted();
    try {
      return await action();
    } catch (error) {
      const final = error instanceof ApiError && [401, 403, 404].includes(error.status);
      if (final || attempt === ATTEMPTS) throw error;
      console.warn('Trying again', error);
      await pause(attempt * 1_500, signal);
    }
  }
}
