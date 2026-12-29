import { createHash, randomBytes } from 'node:crypto';

export const newSalt = () => randomBytes(32).toString('hex');

/**
 * What Stellar stores instead of the number. The browser computes the same
 * hash (apps/web/src/lib/score-check.ts).
 */
export function hashNumber(
  { inviteHash, address, day }: { inviteHash: string; address: string; day: number },
  value: number | null,
  salt: string,
): string {
  return createHash('sha256')
    .update(JSON.stringify([inviteHash, address, day, value, salt]))
    .digest('hex');
}
