export const PLAYERS = ['Ada', 'Deniz'] as const;
export type Player = (typeof PLAYERS)[number];

export const STEPS = ['wallets', 'money', 'stakes', 'days', 'payout', 'check'] as const;
export type Step = (typeof STEPS)[number];

/** Two wallets, top-ups, and stakes, six check-ins, three days, the payout. */
export const TRANSACTIONS = 16;
export const DAYS = 3;

/** One thing that happened, shown alone. */
export interface Beat {
  id: string;
  step: Step;
  kind:
    | 'wallet'
    | 'session'
    | 'money'
    | 'stake'
    | 'refused'
    | 'checkin'
    | 'result'
    | 'payout'
    | 'check';
  /** Missing when it concerns both, like a tie. */
  player?: Player | undefined;
  title: string;
  detail: string;
  /** Transaction on Stellar. Both results of a day share one. */
  hash?: string;
  /** In XLM. */
  amount?: number;
  /** Zero-based. */
  day?: number;
  value?: number;
  success?: boolean;
}

/** What the page says while nothing new happens. */
export interface Wait {
  step: Step;
  title: string;
  detail: string;
  /** Players whose transaction is on its way. */
  sending?: Player[];
}

/** Of the days, in milliseconds on this device's clock. */
export interface Schedule {
  start: number;
  end: number;
}

interface PlayerView {
  wallet: boolean;
  /** In XLM. */
  balance: number;
  days: { value: number | null; success: boolean | null }[];
}

export interface Stage {
  players: Record<Player, PlayerView>;
  /** XLM in the contract. */
  pool: number;
}

const newPlayer = (): PlayerView => ({
  wallet: false,
  balance: 0,
  days: Array.from({ length: DAYS }, () => ({ value: null, success: null })),
});

/**
 * What is on the stage after these beats. While the last one is still flying,
 * its money has left one place and not reached the other.
 */
export function getStage(beats: Beat[], flying: boolean): Stage {
  const stage: Stage = {
    players: { Ada: newPlayer(), Deniz: newPlayer() },
    pool: 0,
  };
  beats.forEach((beat, index) => {
    const landed = !flying || index < beats.length - 1;
    const { kind, amount = 0, day = 0 } = beat;
    const player = beat.player && stage.players[beat.player];
    if (kind === 'stake' && player) player.balance -= amount;
    if (kind === 'payout') stage.pool -= amount;
    if (!landed) return;
    if (kind === 'stake') stage.pool += amount;
    if (kind === 'payout') {
      const paid = player ? [player] : Object.values(stage.players);
      for (const each of paid) each.balance += amount / paid.length;
    }
    if (!player) return;
    if (kind === 'wallet') player.wallet = true;
    if (kind === 'money') player.balance += amount;
    const cell = player.days[day];
    if (kind === 'checkin' && cell) cell.value = beat.value ?? null;
    if (kind === 'result' && cell) cell.success = beat.success ?? null;
  });
  return stage;
}

export const getScore = ({ days }: PlayerView) =>
  days.filter(({ success }) => success).length;
