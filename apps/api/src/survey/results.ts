export const CHOICES = ['duel', 'deposit', 'neither'] as const;
export type Choice = (typeof CHOICES)[number];
export type Results = Record<Choice, number> & { total: number };

/** Also names the choices that nobody made. */
export function countChoices(
  groups: { choice: Choice; count: number }[],
): Results {
  const results: Results = { duel: 0, deposit: 0, neither: 0, total: 0 };
  for (const { choice, count } of groups) {
    results[choice] += count;
    results.total += count;
  }
  return results;
}
