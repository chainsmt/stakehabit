'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { showcaseApi } from '@/lib/api';
import { describeError } from '@/lib/errors';
import { getLanguage, t } from '@/lib/language';
import {
  DAYS,
  getScore,
  getStage,
  STEPS,
  TRANSACTIONS,
  type Beat,
  type Schedule,
  type Step,
  type Wait,
} from '@/lib/showcase-stage';
import { Button, buttonClass } from './button';
import { ErrorMessage } from './field';
import { ShowcaseStage } from './showcase-stage';
import { SiteFooter, SiteHeader } from './site';

/** Most of the app's code, so it does not delay the page. */
const load = () => import('@/lib/showcase');

/** How long something travels across the stage. */
const FLIGHT_MS = 1_300;
/** Time to read what happened, shorter while more is waiting. */
const HOLD_MS = 1_500;
const SHORT_HOLD_MS = 700;

const getStepNames = (): Record<Step, string> => ({
  wallets: t('Wallets', 'Cüzdanlar'),
  money: t('Test money', 'Test parası'),
  stakes: t('Stakes', 'Yatırma'),
  days: t('Three days', 'Üç gün'),
  payout: t('Payout', 'Ödeme'),
  check: t('Check', 'Kontrol'),
});

export function Showcase() {
  const [available, setAvailable] = useState(true);
  const [started, setStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState<Wait | null>(null);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const { beats, flying, busy, more, add, reset } = useBeats();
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
    reset();
    setError(null);
    setWait(null);
    setSchedule(null);
    setStarted(true);
    window.scrollTo({ top: 0 });
    const live =
      <T,>(action: (value: T) => void) =>
      (value: T) => {
        if (!current.signal.aborted) action(value);
      };
    try {
      const { runShowcase } = await load();
      await runShowcase(
        { beat: live(add), wait: live(setWait), schedule: live(setSchedule) },
        current.signal,
      );
    } catch (cause) {
      if (current.signal.aborted) return;
      console.error('The demo stopped', cause);
      setError(describeError(cause));
    }
  }

  const last = beats.at(-1);
  const done = !busy && !more && last?.kind === 'check';
  const running = started && !done && !error;
  const now = useClock(running);
  const clock = running && schedule ? getDay(schedule, now) : null;
  // A beat stays until the next one, except when something else is awaited.
  const waiting = getDayWait(schedule, now, last) ?? wait;
  const caption = busy && last ? last : (waiting ?? last);
  const sending = busy || !running ? [] : (waiting?.sending ?? []);
  const recording = running
    ? getUnrecordedDay(schedule, now, flying ? beats.slice(0, -1) : beats)
    : null;
  const step = done ? null : (caption?.step ?? (started ? 'wallets' : null));
  const stage = getStage(beats, flying);

  return (
    <>
      <div className="flex min-h-svh flex-col">
        <SiteHeader language={getLanguage()} />
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-2.5 px-4 pb-3 sm:gap-4 sm:px-8 sm:pb-6">
          {started && <Progress step={step} done={done} />}
          {started ? (
            <Caption
              title={
                error
                  ? t('The demo stopped', 'Demo durdu')
                  : done
                    ? getResult(stage.players)
                    : (caption?.title ?? t('Starting', 'Başlıyor'))
              }
              waiting={running && !busy}
              clock={clock?.text}
            >
              {error ? (
                <>
                  <ErrorMessage>{error}</ErrorMessage>
                  <Button className="mt-3" onClick={() => void start()}>
                    {t('Start again', 'Yeniden başlat')}
                  </Button>
                </>
              ) : done ? (
                <div className="mt-2 flex flex-wrap gap-3">
                  <Link href="/start" className={buttonClass()}>
                    {t('Play it yourself', 'Kendin oyna')}
                  </Link>
                  <Button variant="secondary" onClick={() => void start()}>
                    {t('Run it again', 'Tekrar çalıştır')}
                  </Button>
                </div>
              ) : (
                <p className="text-muted sm:text-lg">{caption?.detail}</p>
              )}
            </Caption>
          ) : (
            <Intro available={available} onStart={() => void start()} />
          )}
          <ShowcaseStage
            stage={stage}
            beat={busy ? last : undefined}
            flight={flying ? FLIGHT_MS : null}
            sending={sending}
            today={clock?.day ?? null}
            recording={recording}
            done={done}
          />
          <Transactions beats={beats} sending={sending.length > 0 || recording !== null} />
        </main>
      </div>
      <SiteFooter language={getLanguage()} />
    </>
  );
}

/** Shows what happens one by one, although some of it happens at once. */
function useBeats() {
  const [queue, setQueue] = useState<Beat[]>([]);
  const [shown, setShown] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'flying' | 'landed'>('idle');
  const more = queue.length > shown;
  const crowded = queue.length > shown + 1;

  useEffect(() => {
    if (phase === 'idle') {
      if (!more) return;
      // The queue fills from outside React, so this is where a beat starts.
      // oxlint-disable-next-line react/set-state-in-effect
      setShown((count) => count + 1);
      setPhase('flying');
      return;
    }
    const timer = setTimeout(
      () => {
        if (phase === 'flying') return setPhase('landed');
        // Straight to the next one, so that nothing else shows in between.
        if (more) setShown((count) => count + 1);
        setPhase(more ? 'flying' : 'idle');
      },
      phase === 'flying' ? FLIGHT_MS : crowded ? SHORT_HOLD_MS : HOLD_MS,
    );
    return () => clearTimeout(timer);
  }, [phase, more, crowded]);

  const add = useCallback(
    (beat: Beat) =>
      setQueue((old) => (old.some(({ id }) => id === beat.id) ? old : [...old, beat])),
    [],
  );
  const reset = useCallback(() => {
    setQueue([]);
    setShown(0);
    setPhase('idle');
  }, []);
  return {
    beats: queue.slice(0, shown),
    flying: phase === 'flying',
    busy: phase !== 'idle',
    more,
    add,
    reset,
  };
}

function getDay(schedule: Schedule, now: number) {
  const length = (schedule.end - schedule.start) / DAYS;
  if (now >= schedule.end) return null;
  const day = now < schedule.start ? null : Math.floor((now - schedule.start) / length);
  const next = day === null ? schedule.start : schedule.start + (day + 1) * length;
  const left = Math.ceil((next - now) / 1000);
  return {
    day,
    text:
      day === null
        ? t(`Day 1 in ${left} s`, `1. güne ${left} sn`)
        : t(`Day ${day + 1} ends in ${left} s`, `${day + 1}. günün bitmesine ${left} sn`),
  };
}

/** The first day that is over, but whose results are not on the stage yet. */
function getUnrecordedDay(schedule: Schedule | null, now: number, beats: Beat[]): number | null {
  if (!schedule) return null;
  const length = (schedule.end - schedule.start) / DAYS;
  const closed = Math.min(DAYS, Math.floor((now - schedule.start) / length));
  const recorded = Math.floor(beats.filter(({ kind }) => kind === 'result').length / 2);
  return recorded < closed ? recorded : null;
}

function getDayWait(schedule: Schedule | null, now: number, last: Beat | undefined): Wait | null {
  if (!schedule || last?.step === 'payout' || last?.step === 'check') return null;
  if (now >= schedule.end) {
    return {
      step: 'days',
      title: t('The three days are over', 'Üç gün bitti'),
      detail: t('The contract counts the last signatures and pays.', 'Sözleşme son imzaları sayıyor ve ödemeyi yapacak.'),
    };
  }
  const day = getDay(schedule, now)?.day ?? null;
  return day === null
    ? {
        step: 'days',
        title: t('The first day starts in a moment', 'İlk gün başlamak üzere'),
        detail: t('The goal is 20 pages a day for three days. A day lasts 30 seconds here.', 'Hedef, üç gün boyunca günde 20 sayfa. Burada bir gün 30 saniye sürüyor.'),
      }
    : {
        step: 'days',
        title: t(`Day ${day + 1} of ${DAYS}`, `${DAYS} günün ${day + 1}. günü`),
        detail: t('Both have to read 20 pages before the day ends. Each of them signs the result.', 'İkisi de gün bitmeden 20 sayfa okumalı. Herkes kendi sonucunu imzalar.'),
      };
}

function getResult(players: ReturnType<typeof getStage>['players']): string {
  const difference = getScore(players.Ada) - getScore(players.Deniz);
  if (difference === 0) return t('A tie, both get 10 XLM back', 'Berabere, para geri döndü');
  const winner = difference > 0 ? 'Ada' : 'Deniz';
  return t(
    `${winner} wins the 20 XLM`,
    `${winner} 20 XLM'yi kazandı`,
  );
}

const titleClass =
  'font-display text-2xl leading-tight font-extrabold tracking-[-0.02em] sm:text-4xl';

function Intro({ available, onStart }: { available: boolean; onStart: () => void }) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
      <div className="max-w-2xl">
        <h1 className={titleClass}>{t('Watch a whole duel', 'Baştan sona bir düello izle')}</h1>
        <p className="mt-1 text-muted sm:text-lg">
          {t(
            'Two scripted players, about three minutes, and 16 real transactions on Stellar Testnet. You need no wallet.',
            'İki otomatik oyuncu, yaklaşık üç dakika ve Stellar Testnet’te 16 gerçek işlem. Cüzdan gerekmez.',
          )}
        </p>
        {!available && (
          <ErrorMessage>{t('The demo is not available on this server.', 'Demo bu sunucuda kapalı.')}</ErrorMessage>
        )}
      </div>
      <Button className="min-h-14 shrink-0 px-10 text-lg" disabled={!available} onClick={onStart}>
        {t('Start the demo', 'Demoyu başlat')}
      </Button>
    </div>
  );
}

/** Has a fixed height, so the stage never moves. */
function Caption({
  title,
  waiting,
  clock,
  children,
}: {
  title: string;
  waiting: boolean;
  /** Time left in the current day. */
  clock: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-[5.5rem] flex-col gap-x-8 sm:min-h-[5.5rem] sm:flex-row sm:justify-between">
      <div role="status" key={title} className="motion-safe:animate-[caption_.35s_cubic-bezier(.16,1,.3,1)]">
        <h1 className={titleClass}>
          {title}
          {waiting && <Dots />}
        </h1>
        {children}
      </div>
      {clock && (
        <p className="shrink-0 font-semibold tabular-nums max-sm:order-first max-sm:-mt-8 max-sm:mb-2 max-sm:text-right sm:mt-1.5 sm:text-xl">
          {clock}
        </p>
      )}
    </div>
  );
}

function Dots() {
  return (
    <span aria-hidden className="ml-2 inline-flex gap-1 align-middle">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-1.5 rounded-full bg-you motion-safe:animate-pulse"
          style={{ animationDelay: `${i * 200}ms` }}
        />
      ))}
    </span>
  );
}

function Progress({
  step,
  done,
}: {
  step: Step | null;
  done: boolean;
}) {
  const names = getStepNames();
  const current = done ? STEPS.length : step ? STEPS.indexOf(step) : -1;
  return (
    <div>
      <ol className="grid grid-cols-6 gap-1.5 sm:gap-2">
        {STEPS.map((id, index) => (
          <li key={id} aria-current={index === current ? 'step' : undefined}>
            <span
              className={`block h-1.5 rounded-full transition-colors duration-500 ${index < current ? 'bg-you' : index === current ? 'bg-ink' : 'bg-line'}`}
            />
            <span
              className={`mt-1.5 hidden sm:block ${index === current ? 'font-bold' : 'text-muted'}`}
            >
              {names[id]}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-1 min-h-6 font-bold sm:hidden">
        {done ? t('Finished', 'Bitti') : step && names[step]}
      </p>
    </div>
  );
}

/** One mark for every transaction, filled when Stellar has confirmed it. */
function Transactions({ beats, sending }: { beats: Beat[]; sending: boolean }) {
  const confirmed = beats.filter(
    ({ hash }, index) => hash && beats.findIndex((beat) => beat.hash === hash) === index,
  );
  const latest = confirmed.at(-1);
  return (
    <section aria-label={t('Transactions', 'İşlemler')}>
      <p className="mb-1 font-semibold tabular-nums">
        {t(
          `${confirmed.length} of ${TRANSACTIONS} transactions confirmed on Stellar`,
          `${TRANSACTIONS} işlemin ${confirmed.length} tanesi Stellar'da onaylandı`,
        )}
      </p>
      <ol className="flex gap-1 sm:gap-2">
        {Array.from({ length: Math.max(TRANSACTIONS, confirmed.length) }, (_, index) => {
          const beat = confirmed[index];
          const next = sending && index === confirmed.length;
          return (
            <li key={index} className="flex-1">
              {beat ? (
                <a
                  href={getLink(beat)}
                  target="_blank"
                  rel="noreferrer"
                  title={beat.title}
                  aria-label={t(`Transaction ${index + 1}: ${beat.title}`, `${index + 1}. işlem: ${beat.title}`)}
                  className="grid h-8 place-items-center rounded-lg sm:h-9 bg-you font-bold text-on-you tabular-nums hover:bg-ink hover:text-paper motion-safe:animate-[pop_.5s_cubic-bezier(.16,1,.3,1)]"
                >
                  {index + 1}
                </a>
              ) : (
                <span
                  className={`grid h-8 place-items-center rounded-lg sm:h-9 border border-dashed tabular-nums ${next ? 'border-ink font-bold motion-safe:animate-pulse' : 'border-muted/50 text-muted'}`}
                >
                  {index + 1}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-1 flex min-h-6 items-baseline justify-between gap-4">
        <span className="min-w-0 truncate text-muted">
          {latest
            ? t(`Transaction ${confirmed.length}: ${latest.title}`, `${confirmed.length}. işlem: ${latest.title}`)
            : t('Each box is one transaction, not a day.', 'Her kutu bir gün değil, bir işlemdir.')}
        </span>
        {latest && (
          <a
            href={getLink(latest)}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 font-semibold underline underline-offset-4"
          >
            {t('View on Stellar', "Stellar'da gör")}
          </a>
        )}
      </p>
    </section>
  );
}

const getLink = ({ hash }: Beat) => `https://stellar.expert/explorer/testnet/tx/${hash}`;

/** The time of this device, renewed while something runs. */
function useClock(running: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [running]);
  return now;
}
