'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import duel from '@/images/duel.webp';
import { showcaseApi } from '@/lib/api';
import { describeError } from '@/lib/errors';
import { getLanguage, t } from '@/lib/language';
import type { Row, ShowcaseState, Step } from '@/lib/showcase';
import { Button, buttonClass } from './button';
import { DuelBoard } from './duel-board';
import { ErrorMessage } from './field';
import { CheckIcon } from './icons';
import { SiteFooter, SiteHeader } from './site';
import { Panel } from './ui';

/** Most of the app's code, so it does not delay the page. */
const load = () => import('@/lib/showcase');

const DAYS = 3;
const emptyDays = Array.from({ length: DAYS }, () => ({ value: null, success: null }));

const getSteps = (): [Step, title: string, text: string][] => [
  [
    'wallets',
    t('Open two wallets', 'İki cüzdan açılır'),
    t('Each player gets a smart account that a Passkey controls. These Passkeys live in this page, so nothing asks for your fingerprint. We pay the fees.', 'Her oyuncunun, Passkey ile yönetilen bir akıllı hesabı olur. Bu Passkey’ler bu sayfanın içinde durur, yani senden parmak izi istenmez. Ücretleri biz öderiz.'),
  ],
  [
    'money',
    t('Add test money', 'Test parası eklenir'),
    t('Free XLM from the faucet of Stellar Testnet.', "Stellar Testnet'in musluğundan ücretsiz XLM gelir."),
  ],
  [
    'stakes',
    t('Stake 10 XLM each', 'İkisi de 10 XLM yatırır'),
    t('Ada creates the duel, and Deniz joins with the invitation. The contract holds both stakes.', 'Ada düelloyu kurar, Deniz davetle katılır. İki tarafın parasını da sözleşme tutar.'),
  ],
  [
    'days',
    t('Read 20 pages a day', 'Günde 20 sayfa okunur'),
    t('Both report their pages for three days. A day lasts 20 seconds here. Our server records each result on Stellar.', 'İkisi de üç gün boyunca sayfasını yazar. Burada bir gün 20 saniye sürer. Sunucumuz her sonucu Stellar’a kaydeder.'),
  ],
  [
    'payout',
    t('Pay the winner', 'Kazanana ödenir'),
    t('The contract sends both stakes to the player with more successful days. Nobody has to claim them.', 'Sözleşme iki tarafın parasını, daha çok günü tutturana gönderir. Kimsenin talep etmesi gerekmez.'),
  ],
  [
    'check',
    t('Check the score', 'Skor kontrol edilir'),
    t('Your browser reads every result from Stellar and compares it with this page.', "Tarayıcın her sonucu Stellar'dan okuyup bu sayfayla karşılaştırır."),
  ],
];

export function Showcase() {
  const [available, setAvailable] = useState(true);
  const [state, setState] = useState<ShowcaseState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState(0);
  const controller = useRef<AbortController>(undefined);

  useEffect(() => {
    showcaseApi.available().then(
      (answer) => setAvailable(answer.available),
      // The start button reports what is wrong.
      () => undefined,
    );
    void load();
    return () => controller.current?.abort();
  }, []);

  async function start() {
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    setError(null);
    setStartedAt(Date.now());
    try {
      const { initialState, runShowcase } = await load();
      setState(initialState);
      await runShowcase((change) => {
        if (!current.signal.aborted) setState((old) => change(old ?? initialState));
      }, current.signal);
    } catch (cause) {
      if (current.signal.aborted) return;
      console.error('The demo stopped', cause);
      setError(describeError(cause));
    }
  }

  const done = state?.step === 'done';
  const running = state !== null && !done && !error;
  return (
    <>
      <SiteHeader language={getLanguage()} />
      <main className="mx-auto max-w-7xl px-5 pt-6 pb-20 sm:px-8 sm:pt-10">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h1 className="font-display text-4xl leading-none font-extrabold tracking-[-0.02em] sm:text-6xl">
              {t('Watch a whole duel', 'Baştan sona bir düello izle')}
            </h1>
            <p className="mt-4 text-lg text-muted sm:text-xl">
              {t(
                'Press start, and two scripted players run through the whole system in about three minutes. You need no wallet and no account. Every transaction is real, on Stellar Testnet.',
                'Başlat’a bas, iki otomatik oyuncu bütün sistemi yaklaşık üç dakikada baştan sona kullansın. Cüzdan ya da hesap gerekmez. Bütün işlemler Stellar Testnet üzerinde gerçekten yapılır.',
              )}
            </p>
            {!state && !error && (
              <Button
                className="mt-7 min-h-14 w-full px-10 text-lg sm:w-auto"
                disabled={!available || startedAt > 0}
                onClick={() => void start()}
              >
                {t('Start the demo', 'Demoyu başlat')}
              </Button>
            )}
            {!available && (
              <ErrorMessage>{t('The demo is not available on this server.', 'Demo bu sunucuda kapalı.')}</ErrorMessage>
            )}
          </div>
          <Image
            src={duel}
            alt=""
            preload
            sizes="(min-width: 64rem) 45vw, 1px"
            className="hidden aspect-[2/1] w-full rounded-3xl object-cover lg:block"
          />
        </div>

        <div className="mt-10 grid items-start gap-6 lg:grid-cols-2 lg:gap-10">
          <div className="space-y-5 lg:sticky lg:top-6">
            {done && <Ending state={state} onRestart={() => void start()} />}
            {error && (
              <div>
                <ErrorMessage>{error}</ErrorMessage>
                <Button className="mt-4" onClick={() => void start()}>
                  {t('Start again', 'Yeniden başlat')}
                </Button>
              </div>
            )}
            <Board state={state} running={running} startedAt={startedAt} />
          </div>
          <Steps state={state} running={running} />
        </div>
      </main>
      <SiteFooter language={getLanguage()} />
    </>
  );
}

function Board({
  state,
  running,
  startedAt,
}: {
  state: ShowcaseState | null;
  running: boolean;
  startedAt: number;
}) {
  const now = useClock(running);
  const challenge = state?.challenge ?? null;
  const status = getStatus(state, now);
  const staked =
    (challenge && challenge.status !== 'draft' ? 10 : 0) + (challenge?.opponent ? 10 : 0);
  return (
    <Panel label={t('Score', 'Skor')}>
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-lg font-bold" role="status">
          {status.text}
        </p>
        {running && (
          <p className="shrink-0 text-muted tabular-nums">
            {status.left ?? formatElapsed(now - startedAt)}
          </p>
        )}
      </div>
      {/* On phones, the steps are below the screen. */}
      <p className="mt-1 mb-6 min-h-12 text-muted">
        {state?.rows.at(-1)?.text ?? t('Nothing has happened yet.', 'Henüz bir şey olmadı.')}
      </p>
      <DuelBoard
        left={{ name: 'Ada', days: challenge?.creator.days ?? emptyDays }}
        right={{ name: 'Deniz', days: challenge?.opponent?.days ?? emptyDays }}
        pool={challenge?.status === 'settled' ? t('paid out', 'ödendi') : `${staked} XLM`}
        today={status.day}
      />
      <dl className="mt-6 flex justify-between gap-4 border-t border-line pt-4">
        <Balance name="Ada" amount={state?.balances.Ada} />
        <Balance name="Deniz" amount={state?.balances.Deniz} right />
      </dl>
    </Panel>
  );
}

function Balance({ name, amount, right = false }: { name: string; amount: bigint | undefined; right?: boolean }) {
  return (
    <div className={right ? 'text-right' : ''}>
      <dt className="text-muted">
        {t(`${name}'s wallet`, `${name}, cüzdan`)}
      </dt>
      <dd className="font-bold tabular-nums">
        {amount === undefined ? t('empty', 'boş') : `${(amount / 10_000_000n).toString()} XLM`}
      </dd>
    </div>
  );
}

function getStatus(
  state: ShowcaseState | null,
  now: number,
): { text: string; day: number | null; left?: string } {
  if (!state) return { text: t('Ready', 'Hazır'), day: null };
  switch (state.step) {
    case 'wallets':
      return { text: t('Opening the wallets', 'Cüzdanlar açılıyor'), day: null };
    case 'money':
      return { text: t('Adding test money', 'Test parası ekleniyor'), day: null };
    case 'stakes':
      return { text: t('Staking', 'Para yatırılıyor'), day: null };
    case 'payout':
      return { text: t('Recording the last day and paying', 'Son gün kaydediliyor ve ödeme yapılıyor'), day: null };
    case 'check':
      return { text: t('Checking the score', 'Skor kontrol ediliyor'), day: null };
    case 'done':
      return { text: t('Finished', 'Bitti'), day: null };
    case 'days':
  }
  const { startAt, endAt } = state.challenge ?? {};
  if (!startAt || !endAt) return { text: '', day: null };
  const start = Date.parse(startAt) - state.clockOffset;
  const length = (Date.parse(endAt) - state.clockOffset - start) / DAYS;
  const seconds = (until: number) => {
    const left = Math.max(0, Math.ceil((until - now) / 1000));
    return t(`${left} s left`, `${left} sn kaldı`);
  };
  if (now < start) {
    return { text: t('The first day starts soon', 'İlk gün başlamak üzere'), day: null, left: seconds(start) };
  }
  const day = Math.min(DAYS - 1, Math.floor((now - start) / length));
  return {
    text: t(`Day ${day + 1} of ${DAYS}`, `${DAYS} günün ${day + 1}. günü`),
    day,
    left: seconds(start + (day + 1) * length),
  };
}

function Ending({ state, onRestart }: { state: ShowcaseState; onRestart: () => void }) {
  const difference =
    (state.challenge?.creator.successfulDays ?? 0) -
    (state.challenge?.opponent?.successfulDays ?? 0);
  const winner = difference > 0 ? 'Ada' : 'Deniz';
  return (
    <div>
      <p className="text-2xl font-bold tracking-tight text-balance">
        {difference === 0
          ? t('A tie. Both got their 10 XLM back.', 'Berabere. İkisi de 10 XLM geri aldı.')
          : t(
              `${winner} kept more days and got both stakes, 20 XLM.`,
              `${winner} daha çok gün tutturdu ve ortadaki 20 XLM'yi aldı.`,
            )}
      </p>
      <p className="mt-2 text-lg text-muted">
        {t(
          'Now play against our scripted opponent yourself. It takes about four minutes.',
          'Şimdi otomatik rakibimize karşı kendin oyna. Yaklaşık dört dakika sürer.',
        )}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link href="/start" className={buttonClass()}>
          {t('Play it yourself', 'Kendin oyna')}
        </Link>
        <Button variant="secondary" onClick={onRestart}>
          {t('Run the demo again', 'Demoyu tekrar çalıştır')}
        </Button>
      </div>
    </div>
  );
}

function Steps({ state, running }: { state: ShowcaseState | null; running: boolean }) {
  const steps = getSteps();
  const current = state ? steps.findIndex(([id]) => id === state.step) : -1;
  return (
    <ol className="divide-y divide-line">
      {steps.map(([id, title, text], index) => {
        const finished = state?.step === 'done' || index < current;
        const active = index === current;
        return (
          <li
            key={id}
            aria-current={active ? 'step' : undefined}
            className="grid grid-cols-[2.25rem_1fr] gap-x-4 py-5 first:pt-0"
          >
            <span
              className={`grid size-9 place-items-center rounded-full font-bold ${
                finished
                  ? 'bg-you text-on-you'
                  : active
                    ? `bg-ink text-paper ${running ? 'motion-safe:animate-pulse' : ''}`
                    : 'bg-surface text-muted'
              }`}
            >
              {finished ? <CheckIcon className="size-5" /> : index + 1}
              {finished && <span className="sr-only">{t('Finished', 'Bitti')}</span>}
            </span>
            <div className="min-w-0">
              <h2 className="text-xl leading-9 font-bold tracking-tight">{title}</h2>
              <p className="text-muted">{text}</p>
              <Rows rows={state?.rows.filter(({ step }) => step === id) ?? []} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Rows({ rows }: { rows: Row[] }) {
  if (rows.length === 0) return null;
  return (
    <ul className="mt-3 space-y-1">
      {rows.map(({ id, text, hash }) => (
        <li key={id} className="flex items-baseline justify-between gap-4">
          <span className="min-w-0">{text}</span>
          {hash && (
            <a
              href={`https://stellar.expert/explorer/testnet/tx/${hash}`}
              target="_blank"
              rel="noreferrer"
              aria-label={t(`Transaction: ${text}`, `İşlem: ${text}`)}
              className="shrink-0 py-1 font-semibold underline underline-offset-4"
            >
              {t('Transaction', 'İşlem')}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

function formatElapsed(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** The time of this device, renewed while something runs. */
function useClock(running: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [running]);
  return now;
}
