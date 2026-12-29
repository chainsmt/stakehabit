import type { Challenge, Side } from './api';
import { formatStake } from './describe';
import { t } from './language';

export function getSides({ creator, opponent }: Challenge): {
  you: Side | null;
  friend: Side | null;
} {
  return creator.isYou
    ? { you: creator, friend: opponent }
    : { you: opponent, friend: creator };
}

/** Above 0 when you have more successful days than your friend. */
export function getLead(challenge: Challenge): number {
  const { you, friend } = getSides(challenge);
  return (you?.successfulDays ?? 0) - (friend?.successfulDays ?? 0);
}

export function describeLead(challenge: Challenge): string {
  const { you, friend } = getSides(challenge);
  const recorded = [you, friend].some((side) =>
    side?.days.some((day) => day.success !== null),
  );
  if (!recorded) return t('No results yet', 'Henüz sonuç yok');
  const lead = getLead(challenge);
  if (lead === 0) return t('You are level', 'Durum eşit');
  const days = Math.abs(lead);
  const by = t(days === 1 ? '1 day' : `${days} days`, `${days} gün`);
  return lead > 0
    ? t(`You are ahead by ${by}`, `${by} öndesin`)
    : t(`${friend?.name} is ahead by ${by}`, `${friend?.name} ${by} önde`);
}

export type Outcome = 'win' | 'lose' | 'tie' | 'cancelled';

/** Null while the challenge is still running. */
export function getOutcome(challenge: Challenge): Outcome | null {
  if (challenge.status === 'cancelled') return 'cancelled';
  if (challenge.status !== 'settled') return null;
  const lead = getLead(challenge);
  return lead > 0 ? 'win' : lead < 0 ? 'lose' : 'tie';
}

export function describeOutcome(challenge: Challenge): string {
  const { friend } = getSides(challenge);
  const stake = formatStake(challenge);
  const pool = formatStake(challenge, 2n);
  switch (getOutcome(challenge)) {
    case 'win':
      return t(`You won ${pool}.`, `${pool} kazandın.`);
    case 'lose':
      return t(`${friend?.name} won ${pool}.`, `${friend?.name} ${pool} kazandı.`);
    case 'tie':
      return t(
        `It is a tie. You got your ${stake} back.`,
        `Berabere. ${stake} geri aldın.`,
      );
    default:
      return t('Cancelled, stake refunded', 'İptal edildi, para geri verildi');
  }
}

export interface Rival {
  address: string;
  name: string;
  won: number;
  lost: number;
  tied: number;
  /** The newest finished challenge, whose terms a rematch starts with. */
  last: Challenge;
}

/** Your record against each friend, the one you played most first. */
export function getRivals(challenges: Challenge[]): Rival[] {
  const rivals = new Map<string, Rival>();
  // The API sends the newest challenge first.
  for (const challenge of challenges) {
    const outcome = getOutcome(challenge);
    const { friend } = getSides(challenge);
    // A closed account has no address, and nobody can challenge it again.
    if (challenge.practice || !outcome || outcome === 'cancelled') continue;
    if (!friend?.address) continue;
    const { address, name } = friend;
    const rival = rivals.get(address) ?? {
      address, name, won: 0, lost: 0, tied: 0, last: challenge,
    };
    rival[outcome === 'win' ? 'won' : outcome === 'lose' ? 'lost' : 'tied'] += 1;
    rivals.set(address, rival);
  }
  const played = ({ won, lost, tied }: Rival) => won + lost + tied;
  return [...rivals.values()].sort((a, b) => played(b) - played(a));
}
