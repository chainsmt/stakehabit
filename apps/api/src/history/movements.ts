export type MovementKind = 'stake' | 'refund' | 'win';

interface ChallengeInfo {
  role: 'creator' | 'opponent';
  stakeAmount: bigint;
}
interface EventInfo {
  type: string;
  payload: unknown;
}

/** What an event did to one participant's balance, or null for nothing. */
export function toMovement(
  event: EventInfo,
  { role, stakeAmount }: ChallengeInfo,
  address: string,
): { kind: MovementKind; amount: bigint } | null {
  switch (event.type) {
    case 'challenge_created':
      return role === 'creator' ? { kind: 'stake', amount: -stakeAmount } : null;
    case 'challenge_joined':
      return role === 'opponent'
        ? { kind: 'stake', amount: -stakeAmount }
        : null;
    case 'challenge_cancelled':
      return role === 'creator' ? { kind: 'refund', amount: stakeAmount } : null;
    case 'challenge_settled': {
      const { winner } = event.payload as { winner?: string | null };
      if (!winner) return { kind: 'refund', amount: stakeAmount };
      return winner === address
        ? { kind: 'win', amount: 2n * stakeAmount }
        : null;
    }
    default:
      return null;
  }
}
