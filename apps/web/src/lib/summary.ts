import type { Challenge } from './api';
import { formatAmount } from './amount';
import type { TokenCode } from './config';
import { getOpenDay } from './describe';
import { t } from './language';

type Totals = Partial<Record<TokenCode, bigint>>;

export interface Today {
  challenge: Challenge;
  value: number | null;
  closesAt: number;
}

export function summarize(challenges: Challenge[], now: number) {
  const staked: Totals = {};
  const won: Totals = {};
  const today: Today[] = [];
  const add = (totals: Totals, token: TokenCode, amount: bigint) => {
    totals[token] = (totals[token] ?? 0n) + amount;
  };

  for (const challenge of challenges) {
    const { status, token, creator, opponent } = challenge;
    const stake = BigInt(challenge.stakeAmount);
    const [you, friend] = creator.isYou
      ? [creator, opponent]
      : [opponent, creator];
    if (status === 'open' || status === 'active') add(staked, token, stake);
    if (
      status === 'settled' &&
      you &&
      friend &&
      you.successfulDays > friend.successfulDays
    ) {
      add(won, token, 2n * stake);
    }
    const day = getOpenDay(challenge, now);
    if (day) {
      const value = you?.days[day.index]?.value ?? null;
      today.push({ challenge, value, closesAt: day.closesAt });
    }
  }
  return {
    active: challenges.filter(({ status }) => status === 'active').length,
    staked: formatTotals(staked),
    won: formatTotals(won),
    // What still needs a number comes first.
    today: today.sort(
      (a, b) => Number(isMet(a)) - Number(isMet(b)) || a.closesAt - b.closesAt,
    ),
  };
}

function isMet({ challenge, value }: Today): boolean {
  return (value ?? 0) >= challenge.dailyTarget;
}

function formatTotals(totals: Totals): string {
  const parts = (['XLM', 'USDC'] as const)
    .filter((token) => totals[token])
    .map((token) => `${formatAmount(totals[token] ?? 0n)} ${token}`);
  return parts.join(t(' and ', ' ve ')) || '0';
}
