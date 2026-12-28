interface EventRow {
  id: string;
  type: string;
  txHash: string;
  occurredAt: Date;
  payload: unknown;
}

interface Row {
  participants: {
    role: 'creator' | 'opponent';
    user: { name: string; wallet: { contractAddress: string } | null };
  }[];
}

/** One line of the challenge's public record, with its transaction. */
export function describeEvent(event: EventRow, row: Row) {
  const { id, txHash, occurredAt } = event;
  return { id, txHash, occurredAt, text: describe(event, row) };
}

function describe({ type, payload }: EventRow, row: Row): string {
  const name = (role: 'creator' | 'opponent') =>
    row.participants.find((p) => p.role === role)?.user.name ?? 'Someone';
  switch (type) {
    case 'challenge_created':
      return `${name('creator')} staked`;
    case 'challenge_joined':
      return `${name('opponent')} staked`;
    case 'challenge_cancelled':
      return `${name('creator')} got the stake back`;
    case 'result_submitted': {
      const { day, success, actor } = payload as {
        day: number;
        success: boolean;
        actor?: string;
      };
      const player = row.participants.find(
        ({ user }) => actor && user.wallet?.contractAddress === actor,
      );
      const who = player ? `${player.user.name}, day` : 'Day';
      return `${who} ${day + 1}: target ${success ? 'met' : 'missed'}`;
    }
    case 'challenge_settled': {
      const result = payload as {
        creator_score: number;
        opponent_score: number;
      };
      const difference = result.creator_score - result.opponent_score;
      if (difference === 0) return 'Tie, both stakes returned';
      return `Pool paid to ${name(difference > 0 ? 'creator' : 'opponent')}`;
    }
    default:
      return type.replaceAll('_', ' ');
  }
}
