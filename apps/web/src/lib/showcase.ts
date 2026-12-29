import { rpc, scValToNative, xdr } from '@stellar/stellar-sdk';
import { MemoryStorage, type SmartAccountKit } from 'smart-account-kit';
import { api, ApiError, showcaseApi } from './api';
import { RPC_URL, TOKENS } from './config';
import {
  createChallenge,
  joinChallenge,
  readResult,
  readTarget,
  refusesLateSignature,
  refusesPayout,
  signDay,
} from './contract';
import { hexToBytes } from './hex';
import { createInviteSecret } from './invite';
import { createKit, requireSuccess } from './kit';
import { t } from './language';
import { patient } from './patient-rpc';
import { checkScore } from './score-check';
import type { Beat, Player, Schedule, Wait } from './showcase-stage';
import { createSoftwarePasskey } from './software-passkey';

/** What each of them reports. The target is 20, so Deniz misses day 2. */
const PLAN: Record<Player, number[]> = {
  Ada: [22, 25, 21],
  Deniz: [24, 8, 20],
};

interface Wallet {
  name: Player;
  address: string;
  kit: SmartAccountKit;
  token: string;
}

const POLL_MS = 2_500;
/** Check-ins of a day, after its start. The ledger clock is a little behind. */
const CHECK_IN_DELAY_MS: Record<Player, number> = { Ada: 6_000, Deniz: 9_000 };
/** After Deniz has missed day 2, and while day 3 is open. */
const LATE = { missedDay: 1, delayMs: 20_000 };
/** The payout normally takes half a minute after the last day. */
const GIVE_UP_MS = 6 * 60_000;

/**
 * Plays a whole challenge between two new wallets. Everything is real: the
 * smart accounts, the sponsored transactions, the sessions, the check-ins, and
 * the server job that asks for the count. Only the two people are scripted.
 */
export async function runShowcase(
  show: {
    /** Something happened. The same ID can arrive more than once. */
    beat: (beat: Beat) => void;
    /** Nothing happens until the next beat, and this is why. */
    wait: (wait: Wait) => void;
    schedule: (schedule: Schedule) => void;
  },
  signal: AbortSignal,
): Promise<void> {
  const wait = (ms: number) => pause(ms, signal);
  const attempt = <T>(action: () => Promise<T>) => retry(action, signal);

  const firstLedger = attempt(async () => (await server.getLatestLedger()).sequence);

  // 1. Two wallets, each with a Passkey of its own.
  show.wait({
    step: 'wallets',
    title: t('Opening two wallets', 'İki cüzdan açılıyor'),
    detail: t('Both are smart accounts, opened with a new Passkey. We pay the fee, and Stellar confirms in a few seconds.', 'İkisi de yeni bir Passkey ile açılan akıllı hesap. Ücreti biz öderiz, Stellar birkaç saniyede onaylar.'),
    sending: ['Ada', 'Deniz'],
  });
  const open = async (name: Player): Promise<Wallet> => {
    const { passkey, kit, address } = await attempt(async () => {
      const passkey = await createSoftwarePasskey();
      const kit = createKit({ storage: new MemoryStorage(), webAuthn: passkey });
      const wallet = await kit.createWallet('StakeHabit', name, { autoSubmit: true });
      const hash = requireSuccess(wallet.submitResult);
      show.beat({
        id: `wallet-${name}`,
        step: 'wallets',
        kind: 'wallet',
        player: name,
        title: t(`${name} has a wallet`, `${name} cüzdanını açtı`),
        detail: t('It is a contract on Stellar that only this Passkey can use.', "Stellar'da, yalnızca bu Passkey'in kullanabildiği bir sözleşme."),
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
    show.beat({
      id: `session-${name}`,
      step: 'wallets',
      kind: 'session',
      player: name,
      title: t(`${name} signs in`, `${name} giriş yapıyor`),
      detail: t('Our server checks the Passkey against the wallet. There is no password.', "Sunucumuz Passkey'i cüzdanla karşılaştırır. Şifre yok."),
    });
    return { name, address, kit, token };
  };
  const [ada, deniz] = await Promise.all([open('Ada'), open('Deniz')]);

  // 2. Test money from Stellar's faucet.
  show.wait({
    step: 'money',
    title: t('Getting free test money', 'Ücretsiz test parası geliyor'),
    detail: t('It comes from the faucet of Stellar Testnet and has no real value.', "Stellar Testnet'in musluğundan gelir, gerçek değeri yoktur."),
    sending: ['Ada', 'Deniz'],
  });
  await Promise.all(
    [ada, deniz].map(({ name, kit }) =>
      attempt(async () => {
        const result = await kit.fundWallet(TOKENS.XLM.contract);
        const hash = requireSuccess(result);
        const amount = Math.floor(result.amount ?? 0);
        show.beat({
          id: `money-${name}`,
          step: 'money',
          kind: 'money',
          player: name,
          amount,
          title: t(`${name} receives test XLM`, `${name} test XLM aldı`),
          detail: t(`${amount} XLM arrive in the wallet.`, `Cüzdana ${amount} XLM geldi.`),
          hash,
        });
      }),
    ),
  );

  // 3. Both stakes go into the contract.
  const signing = (name: Player) =>
    show.wait({
      step: 'stakes',
      title: t(`${name} signs a stake of 10 XLM`, `${name} 10 XLM için imza atıyor`),
      detail: t('The transaction is on its way. The money leaves the wallet when Stellar confirms it.', 'İşlem yola çıktı. Para, Stellar onayladığı anda cüzdandan çıkar.'),
      sending: [name],
    });
  signing('Ada');
  const invite = await createInviteSecret();
  const { draft, input, now } = await attempt(() =>
    showcaseApi.start(ada.token, invite.hash),
  );
  const clockOffset = Date.parse(now) - Date.now();
  const load = () => showcaseApi.challenge(ada.token, draft.id);
  const events = {
    contractId: draft.contractAddress,
    inviteHash: invite.hash,
    startLedger: await firstLedger,
    names: { [ada.address]: ada.name, [deniz.address]: deniz.name },
  };
  /** Waits for an event of this kind, and shows all that are new. */
  const showEvents = async (expected?: Beat['kind'], count = 1) => {
    const beats = await readEvents(events);
    beats.forEach(show.beat);
    if (expected && beats.filter(({ kind }) => kind === expected).length < count) {
      throw new Error(`Stellar does not show the ${expected} yet`);
    }
  };

  await attempt(async () => {
    // An earlier attempt may have reached Stellar without an answer.
    if ((await load()).status === 'draft') {
      await createChallenge(ada.address, input, draft, ada.kit);
    }
  });
  await attempt(() => showEvents('stake'));
  signing('Deniz');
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
  await attempt(() => showEvents('stake', 2));

  // 4. The days. The visits below also wake the job that closes them.
  const start = Date.parse(challenge.startAt!) - clockOffset;
  const end = Date.parse(challenge.endAt!) - clockOffset;
  const day = (end - start) / challenge.durationDays;
  show.schedule({ start, end });
  void attempt(async () => {
    if (!(await refusesPayout(challenge))) return;
    show.beat({
      id: 'refused',
      step: 'days',
      kind: 'refused',
      title: t('Can somebody take the money early?', 'Biri parayı erken alabilir mi?'),
      detail: t('We ask the contract to pay now. It refuses, because the days are not over.', 'Sözleşmeden hemen ödemesini istiyoruz. Günler bitmediği için reddediyor.'),
    });
  }).catch(() => {
    // Only an extra. The challenge goes on without it.
  });
  void attempt(async () => {
    const { missedDay, delayMs } = LATE;
    await wait(start + (missedDay + 1) * day + delayMs - Date.now());
    if (!(await refusesLateSignature(deniz.address, challenge, missedDay))) return;
    show.beat({
      id: 'late',
      step: 'days',
      kind: 'refused',
      player: 'Deniz',
      day: missedDay,
      title: t('Can Deniz still repair day 2?', 'Deniz 2. günü düzeltebilir mi?'),
      detail: t('Deniz tries to sign day 2 as reached. The contract refuses, because that day is over.', 'Deniz 2. günü tutmuş gibi imzalamayı deniyor. O gün bittiği için sözleşme reddediyor.'),
    });
  }).catch(() => {
    // Only an extra as well.
  });
  const checkIns = [ada, deniz].map(async ({ name, address, token, kit }) => {
    for (const [index, value] of PLAN[name].entries()) {
      await wait(start + index * day + CHECK_IN_DELAY_MS[name] - Date.now());
      let hash: string | undefined;
      try {
        const result = await attempt(() =>
          signDay(address, challenge, { day: index, value }, kit),
        );
        hash = result?.hash;
        await attempt(() => showcaseApi.checkIn(token, draft.id, value, result?.signed));
      } catch (error) {
        // The day counts as missed, as it would for a person.
        console.error(`${name} could not check in`, error);
        continue;
      }
      const met = value >= input.dailyTarget;
      show.beat({
        id: `checkin-${name}-${index}`,
        step: 'days',
        kind: 'checkin',
        player: name,
        day: index,
        value,
        success: met,
        ...(hash && { hash }),
        title: t(`${name} read ${value} pages, and signs it`, `${name} ${value} sayfa okudu ve imzaladı`),
        detail: met
          ? t('The signature goes to Stellar: target reached. The number goes to our server only.', "İmza Stellar'a gider: hedef tuttu. Sayının kendisi yalnızca sunucumuza gider.")
          : t('That is below the target of 20. Deniz signs that too, so this day will not count.', '20 sayfalık hedefin altında. Deniz bunu da imzaladı, bu gün sayılmayacak.'),
      });
    }
  });
  // Handled here, so that a stopped run does not report them as unhandled.
  const allCheckIns = Promise.allSettled(checkIns);

  // 5. The server job asks for the last count and for the payout.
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
    [challenge] = await attempt(() => Promise.all([load(), showEvents()]));
  }
  await allCheckIns;
  await attempt(() => showEvents('payout'));

  // 6. This browser compares the page with Stellar.
  show.wait({
    step: 'check',
    title: t('Checking the score', 'Skor kontrol ediliyor'),
    detail: t('Your browser reads all results from Stellar.', "Tarayıcın bütün sonuçları Stellar'dan okuyor."),
  });
  const { matching, wrong } = await attempt(async () => {
    const target = await readTarget(challenge);
    return checkScore(challenge, target, (address, index) =>
      readResult(challenge, address, index),
    );
  });
  show.beat({
    id: 'check',
    step: 'check',
    kind: 'check',
    success: wrong.length === 0,
    title:
      wrong.length > 0
        ? t('Some results differ from Stellar', 'Bazı sonuçlar Stellar ile uyuşmuyor')
        : t(`${matching} of ${matching} results match Stellar`, `${matching} sonucun hepsi Stellar ile aynı`),
    detail:
      wrong.length > 0
        ? wrong.join('; ')
        : t('Your browser checked them, and the players signed them. Our server decided nothing.', 'Tarayıcın kontrol etti, oyuncular imzaladı. Sunucumuz hiçbir şeye karar vermedi.'),
  });
}

const server = patient(new rpc.Server(RPC_URL));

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
  names: Record<string, Player>;
}): Promise<Beat[]> {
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
    const beat = describe(String(type), names[String(actor)], scValToNative(value), names);
    return beat ? [{ ...beat, id, hash: txHash }] : [];
  });
}

function describe(
  type: string,
  player: Player | undefined,
  value: unknown,
  names: Record<string, Player>,
): Omit<Beat, 'id' | 'hash'> | null {
  switch (type) {
    case 'challenge_created':
    case 'challenge_joined':
      return {
        step: 'stakes',
        kind: 'stake',
        player,
        amount: 10,
        title: t(`10 XLM leave ${player}'s wallet`, `${player}: 10 XLM cüzdandan çıktı`),
        detail:
          type === 'challenge_created'
            ? t('The contract holds them now. Nobody can take them out before the end.', 'Artık sözleşmede duruyor. Bitmeden kimse çekemez.')
            : t('Both stakes are locked in the contract. The duel can begin.', 'İki tarafın parası da sözleşmede kilitli. Düello başlayabilir.'),
      };
    case 'result_submitted': {
      const { day, success } = value as { day: number; success: boolean };
      return {
        step: 'days',
        kind: 'result',
        player,
        day,
        success,
        title: success
          ? t(`${player} gets a point for day ${day + 1}`, `${player} ${day + 1}. günden puan aldı`)
          : t(`${player} gets no point for day ${day + 1}`, `${player} ${day + 1}. günden puan alamadı`),
        detail: t('The contract counts what each player signed. Our server cannot change it.', 'Sözleşme, oyuncuların imzaladığını sayar. Sunucumuz bunu değiştiremez.'),
      };
    }
    case 'challenge_settled': {
      const { winner } = value as { winner?: string | null };
      const paid = winner ? names[winner] : undefined;
      return {
        step: 'payout',
        kind: 'payout',
        player: paid,
        amount: 20,
        title: paid
          ? t(`The contract pays ${paid} 20 XLM`, `Sözleşme 20 XLM ödedi: ${paid}`)
          : t('A tie. Both stakes go back', 'Berabere. İki tarafın parası geri döndü'),
        detail: t('It pays by itself. Nobody had to claim anything.', 'Ödemeyi kendisi yapar. Kimsenin talep etmesi gerekmedi.'),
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
