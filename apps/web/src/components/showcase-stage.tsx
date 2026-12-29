import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { formatNumber } from '@/lib/describe';
import { t } from '@/lib/language';
import {
  DAYS,
  getScore,
  PLAYERS,
  type Beat,
  type Player,
  type Stage,
} from '@/lib/showcase-stage';
import { CheckIcon, CrossIcon, KeyIcon, LockIcon } from './icons';
import { Avatar } from './ui';

type Place = Player | 'contract' | 'server' | 'faucet';

/** From where to where something travels, and nothing for the other beats. */
function getRoutes({ kind, player }: Beat): [from: Place, to: Place][] {
  const to = player ? [player] : [...PLAYERS];
  switch (kind) {
    case 'money':
      return to.map((name) => ['faucet', name]);
    case 'session':
      return to.map((name) => [name, 'server']);
    case 'checkin':
      // The number and the signature go different ways.
      return to.flatMap((name): [Place, Place][] => [
        [name, 'server'],
        [name, 'contract'],
      ]);
    case 'stake':
      return to.map((name) => [name, 'contract']);
    case 'refused':
      return [[player ?? 'server', 'contract']];
    case 'result':
    case 'payout':
      return to.map((name) => ['contract', name]);
    default:
      return [];
  }
}

/** The two wallets, and what stands between them. */
export function ShowcaseStage({
  stage,
  beat,
  flight,
  sending,
  today,
  recording,
  done,
}: {
  stage: Stage;
  /** What is being shown right now. */
  beat: Beat | undefined;
  /** Its travel time in milliseconds, until it has arrived. */
  flight: number | null;
  /** Players whose transaction waits for Stellar. */
  sending: Player[];
  /** Zero-based day that is open now. */
  today: number | null;
  /** Zero-based day that the server is asking the contract to count. */
  recording: number | null;
  done: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const landed = flight === null;
  const scores = PLAYERS.map((name) => getScore(stage.players[name]));
  const leads = (index: number) => scores[index]! > scores[1 - index]!;
  const routes = beat ? getRoutes(beat) : [];
  const refused = beat?.kind === 'refused' && landed;
  const isActive = (place: Place) => routes.some((route) => route[landed ? 1 : 0] === place);

  return (
    <div
      ref={root}
      className="daylight relative isolate grid flex-1 grid-cols-2 grid-rows-[auto_1fr_auto] gap-2.5 overflow-hidden rounded-3xl bg-linear-to-b from-[#fdbb3a] to-sun p-2.5 text-ink sm:grid-cols-[1fr_minmax(13rem,.8fr)_1fr] sm:grid-rows-[1fr_auto] sm:gap-x-14 sm:gap-y-5 sm:p-6 lg:gap-x-24"
    >
      <span data-place="faucet" className="absolute top-0 left-1/2" />
      {PLAYERS.map((name, index) => (
        <PlayerCard
          key={name}
          name={name}
          view={stage.players[name]}
          beat={beat?.player === name || (beat?.kind === 'payout' && !beat.player) ? beat : undefined}
          landed={landed}
          active={isActive(name)}
          sending={sending.includes(name)}
          today={today}
          winner={done && leads(index)}
          className={index === 0 ? 'sm:col-start-1' : 'sm:col-start-3'}
        />
      ))}
      <div
        data-place="contract"
        className={`relative col-span-2 flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-white transition duration-300 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:flex-col sm:justify-center sm:gap-0 sm:py-4 sm:text-center ${refused ? 'bg-alert motion-safe:animate-[refuse_.5s]' : 'bg-night'} ${isActive('contract') ? 'ring-4 ring-white' : ''}`}
      >
        <div>
          <p className="flex items-center gap-2 font-bold sm:justify-center">
            <LockIcon className="size-5" />
            {t('Contract on Stellar', "Stellar'daki sözleşme")}
          </p>
          <p className="text-white/85">
            {refused
              ? beat.player
                ? t('Refused: too late', 'Reddedildi: geç')
                : t('Refused: too early', 'Reddedildi: erken')
              : stage.pool > 0
                ? t('locked until the end', 'sonuna kadar kilitli')
                : done
                  ? t('all paid out', 'hepsi ödendi')
                  : t('empty', 'boş')}
          </p>
        </div>
        <div className="flex flex-col items-end sm:items-center">
          <Coins amount={stage.pool} />
          <p className="font-display text-2xl leading-none font-extrabold tabular-nums sm:text-5xl">
            {stage.pool} XLM
          </p>
        </div>
      </div>
      <div
        data-place="server"
        className={`col-span-2 rounded-2xl bg-paper px-4 py-2 transition-shadow duration-300 max-sm:flex max-sm:items-baseline max-sm:justify-between max-sm:gap-3 max-sm:whitespace-nowrap sm:col-span-1 sm:col-start-2 sm:row-start-2 sm:py-3 sm:text-center ${isActive('server') ? 'ring-4 ring-you' : ''}`}
      >
        <p className="font-bold whitespace-nowrap">{t('StakeHabit server', 'StakeHabit sunucusu')}</p>
        <p
          className={`text-sm ${recording === null ? 'text-muted max-sm:hidden' : 'font-semibold text-you motion-safe:animate-pulse'}`}
        >
          {recording === null
            ? t('stores the pages, not the score', 'sayfaları tutar, skoru değil')
            : t(`asks to count day ${recording + 1}`, `${recording + 1}. günü saydırıyor`)}
        </p>
      </div>
      {beat &&
        flight !== null &&
        routes.map(([from, to]) => (
          <Flight key={`${beat.id}-${to}`} stage={root} from={from} to={to} duration={flight}>
            <Payload beat={beat} to={to} />
          </Flight>
        ))}
    </div>
  );
}

function PlayerCard({
  name,
  view,
  beat,
  landed,
  active,
  sending,
  today,
  winner,
  className,
}: {
  name: Player;
  view: Stage['players'][Player];
  /** The current beat, when it is about this player. */
  beat: Beat | undefined;
  landed: boolean;
  active: boolean;
  sending: boolean;
  today: number | null;
  winner: boolean;
  className: string;
}) {
  const you = name === 'Ada';
  const amount = beat?.amount && (beat.player ? beat.amount : beat.amount / 2);
  // Money leaves at the start of its way, and arrives at the end.
  const change =
    amount && beat.kind === 'stake'
      ? `−${amount}`
      : amount && landed && (beat.kind === 'money' || beat.kind === 'payout')
        ? `+${formatNumber(amount)}`
        : null;
  return (
    <section
      data-place={name}
      aria-label={name}
      className={`relative flex min-w-0 flex-col rounded-2xl p-3 transition duration-300 sm:row-span-2 sm:row-start-1 sm:p-5 ${view.wallet ? 'bg-paper' : 'bg-white/50'} ${active || winner ? (you ? 'ring-4 ring-you' : 'ring-4 ring-ink') : ''} ${className}`}
    >
      <div className="flex items-center gap-2 sm:gap-3">
        <Avatar name={name} you={you} />
        <p className="truncate text-lg font-bold sm:text-2xl">{name}</p>
        <p
          className={`ml-auto font-display text-4xl leading-none font-extrabold tabular-nums sm:text-6xl ${you ? 'text-you' : ''}`}
        >
          {getScore(view)}
          <span className="sr-only"> {t('successful days', 'başarılı gün')}</span>
        </p>
      </div>
      <div className="relative mt-2 sm:mt-5">
        <p className="text-sm text-muted sm:text-base">{t('Wallet', 'Cüzdan')}</p>
        <p className="text-lg font-bold whitespace-nowrap tabular-nums sm:text-3xl">
          {view.wallet ? `${formatNumber(view.balance)} XLM` : t('not open yet', 'henüz yok')}
        </p>
        {change && (
          <p
            key={beat?.id}
            className={`absolute top-0 right-0 rounded-full px-2.5 py-0.5 font-bold tabular-nums motion-safe:animate-[pop_.5s_cubic-bezier(.16,1,.3,1)] sm:px-3 sm:py-1 sm:text-xl ${change.startsWith('+') ? 'bg-you text-on-you' : 'bg-ink text-paper'}`}
          >
            {change}
          </p>
        )}
      </div>
      <ol className="mt-2 grid grid-cols-3 gap-1.5 sm:mt-auto sm:gap-2.5">
        {view.days.slice(0, DAYS).map(({ value, success }, day) => (
          <li key={day} className="text-center">
            <span
              className={`text-xs sm:text-base ${today === day ? 'font-bold' : 'text-muted'}`}
            >
              {today === day ? t('Today', 'Bugün') : t(`Day ${day + 1}`, `${day + 1}. gün`)}
            </span>
            <span
              className={`relative grid h-10 place-items-center rounded-lg text-lg font-bold tabular-nums transition-colors duration-500 sm:h-16 sm:text-2xl ${
                success === null
                  ? `border-2 border-dashed ${today === day ? 'border-ink' : 'border-muted/50'}`
                  : success
                    ? you
                      ? 'bg-you text-on-you'
                      : 'bg-ink text-paper'
                    : 'bg-line text-ink'
              }`}
            >
              {value}
              {success !== null && (
                <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-paper text-ink ring-2 ring-line motion-safe:animate-[pop_.5s_cubic-bezier(.16,1,.3,1)] sm:size-7">
                  {success ? <CheckIcon className="size-3 sm:size-4" /> : <CrossIcon className="size-3 sm:size-4" />}
                  <span className="sr-only">
                    {success ? t('target met', 'hedef tuttu') : t('missed', 'kaçtı')}
                  </span>
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
      {sending && (
        <p className="absolute inset-x-2 bottom-2 flex items-center justify-center gap-2 rounded-xl bg-ink px-2 py-2.5 text-sm font-semibold text-paper motion-safe:animate-[pop_.4s_cubic-bezier(.16,1,.3,1)] sm:inset-x-4 sm:bottom-4 sm:py-4 sm:text-lg">
          <KeyIcon className="size-5 motion-safe:animate-pulse" />
          {t('Waiting for Stellar', 'Stellar bekleniyor')}
        </p>
      )}
    </section>
  );
}

/** One coin for every 5 XLM. */
function Coins({ amount }: { amount: number }) {
  return (
    <div className="flex h-7 items-center justify-center max-sm:mb-0.5 sm:my-3 sm:h-12" aria-hidden>
      {Array.from({ length: Math.max(0, amount / 5) }, (_, index) => (
        <span
          key={index}
          className="-ml-2 first:ml-0 motion-safe:animate-[pop_.5s_cubic-bezier(.16,1,.3,1)_backwards]"
          style={{ animationDelay: `${(index % 2) * 90}ms` }}
        >
          <Coin className="size-7 sm:size-12" />
        </span>
      ))}
    </div>
  );
}

function Coin({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="32" cy="32" r="31" fill="#b45309" />
      <circle cx="32" cy="32" r="28" fill="#ffc53d" />
      <path
        d="M46 22H28a5 5 0 0 0 0 10h8a5 5 0 0 1 0 10H18"
        fill="none"
        stroke="#92400e"
        strokeWidth="6"
      />
    </svg>
  );
}

function Payload({ beat, to }: { beat: Beat; to: Place }): ReactNode {
  const { kind, amount, player, value, day = 0, success } = beat;
  const chip =
    'flex items-center gap-2 rounded-full px-4 py-2 font-bold whitespace-nowrap shadow-[0_6px_16px_rgb(17_24_39/.3)] sm:px-5 sm:py-2.5 sm:text-xl';
  const color = player === 'Ada' ? 'bg-you text-on-you' : 'bg-ink text-paper ring-1 ring-paper/40';
  switch (kind) {
    case 'money':
    case 'stake':
    case 'payout':
      return (
        <span className={`${chip} bg-paper pl-2 sm:pl-2.5`}>
          <Coin className="size-8 sm:size-11" />
          {formatNumber(player ? amount! : amount! / 2)} XLM
        </span>
      );
    case 'session':
      return (
        <span className={`${chip} ${color}`}>
          <KeyIcon className="size-5" />
          Passkey
        </span>
      );
    case 'checkin':
      return to === 'contract' ? (
        <span className={`${chip} bg-paper`}>
          <KeyIcon className="size-5" />
          {success ? t('Signed: reached', 'İmza: tuttu') : t('Signed: missed', 'İmza: kaçtı')}
        </span>
      ) : (
        <span className={`${chip} ${color}`}>{t(`${value} pages`, `${value} sayfa`)}</span>
      );
    case 'result':
      return (
        <span className={`${chip} ${success ? color : 'bg-line text-ink'}`}>
          {success ? <CheckIcon className="size-5" /> : <CrossIcon className="size-5" />}
          {t(`${player}, day ${day + 1}`, `${player}, ${day + 1}. gün`)}
        </span>
      );
    case 'refused':
      return <span className={`${chip} bg-alert text-white`}>{player ? t(`Day ${day + 1} reached?`, `${day + 1}. gün tuttu?`) : t('Pay now?', 'Şimdi öde?')}</span>;
    default:
      return null;
  }
}

/** Carries its content from one place on the stage to another, in an arc. */
function Flight({
  stage,
  from,
  to,
  duration,
  children,
}: {
  stage: RefObject<HTMLDivElement | null>;
  from: Place;
  to: Place;
  duration: number;
  children: ReactNode;
}) {
  const element = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const own = element.current;
    const root = stage.current;
    if (!own || !root) return;
    const frame = root.getBoundingClientRect();
    const center = (place: Place) => {
      const box = root.querySelector(`[data-place="${place}"]`)!.getBoundingClientRect();
      return [
        box.x + box.width / 2 - frame.x - own.offsetWidth / 2,
        box.y + box.height / 2 - frame.y - own.offsetHeight / 2,
      ] as const;
    };
    const [x1, y1] = center(from);
    const [x2, y2] = center(to);
    const at = (x: number, y: number, scale: number) =>
      `translate(${x}px, ${y}px) scale(${scale})`;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const middle = at((x1 + x2) / 2, Math.max(0, (y1 + y2) / 2 - 36), 1.12);
    const animation = own.animate(
      still
        ? [{ transform: at(x2, y2, 1) }, { transform: at(x2, y2, 1) }]
        : [
            { transform: at(x1, y1, 0.6), opacity: 0, easing: 'ease-out' },
            { transform: at(x1, y1, 1.1), opacity: 1, offset: 0.2, easing: 'ease-in' },
            { transform: middle, opacity: 1, offset: 0.6, easing: 'ease-out' },
            { transform: at(x2, y2, 0.9), opacity: 1 },
          ],
      { duration, fill: 'both' },
    );
    return () => animation.cancel();
  }, [stage, from, to, duration]);
  return (
    <div ref={element} aria-hidden className="pointer-events-none absolute top-0 left-0 z-10">
      {children}
    </div>
  );
}
