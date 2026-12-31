import type { Challenge } from './api';

export function getStats(challenges: Challenge[]) {
  const stats = { won: 0, tied: 0, lost: 0 };
  let successfulDays = 0;
  let recordedDays = 0;
  let bestStreak = 0;
  let practiceRounds = 0;

  for (const { status, creator, opponent, practice } of challenges) {
    if (practice) {
      if (status === 'settled') practiceRounds += 1;
      continue;
    }
    const [you, friend] = creator.isYou
      ? [creator, opponent]
      : [opponent, creator];
    if (!you || !friend) continue;
    if (status === 'settled') {
      const difference = you.successfulDays - friend.successfulDays;
      stats[difference > 0 ? 'won' : difference < 0 ? 'lost' : 'tied'] += 1;
    }
    let streak = 0;
    for (const { success } of you.days) {
      if (success === null) continue;
      recordedDays += 1;
      if (success) successfulDays += 1;
      streak = success ? streak + 1 : 0;
      bestStreak = Math.max(bestStreak, streak);
    }
  }
  return { ...stats, successfulDays, recordedDays, bestStreak, practiceRounds };
}
