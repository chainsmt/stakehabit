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
    user: { name: string };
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
      const { day, success } = payload as { day: number; success: boolean };
      return `Day ${day + 1} recorded: target ${success ? 'met' : 'missed'}`;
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
