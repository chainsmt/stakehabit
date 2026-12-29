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

function describe(
  { type, payload }: EventRow,
  row: Row,
): { en: string; tr: string } {
  const find = (role: 'creator' | 'opponent') =>
    row.participants.find((p) => p.role === role)?.user.name;
  const both = (
    role: 'creator' | 'opponent',
    en: (name: string) => string,
    tr: (name: string) => string,
  ) => ({ en: en(find(role) ?? 'Someone'), tr: tr(find(role) ?? 'Biri') });
  switch (type) {
    case 'challenge_created':
      return both('creator', (n) => `${n} staked`, (n) => `${n} yatırdı`);
    case 'challenge_joined':
      return both('opponent', (n) => `${n} staked`, (n) => `${n} yatırdı`);
    case 'challenge_cancelled':
      return both(
        'creator',
        (n) => `${n} got the stake back`,
        (n) => `${n} parasını geri aldı`,
      );
    case 'result_submitted': {
      const { day, success, actor } = payload as {
        day: number;
        success: boolean;
        actor?: string;
      };
      const player = row.participants.find(
        ({ user }) => actor && user.wallet?.contractAddress === actor,
      );
      const who = player ? `${player.user.name}, ` : '';
      return {
        en: `${who}${who ? 'day' : 'Day'} ${day + 1}: target ${success ? 'met' : 'missed'}`,
        tr: `${who}${day + 1}. gün: hedef ${success ? 'tuttu' : 'kaçtı'}`,
      };
    }
    case 'challenge_settled': {
      const result = payload as {
        creator_score: number;
        opponent_score: number;
      };
      const difference = result.creator_score - result.opponent_score;
      if (difference === 0) {
        return {
          en: 'Tie, both stakes returned',
          tr: 'Berabere, iki tarafın parası geri verildi',
        };
      }
      return both(
        difference > 0 ? 'creator' : 'opponent',
        (n) => `Pool paid to ${n}`,
        (n) => `Ortadaki paranın ödendiği kişi: ${n}`,
      );
    }
    default: {
      const text = type.replaceAll('_', ' ');
      return { en: text, tr: text };
    }
  }
}
