import type { Challenge } from './api';
import { bytesToHex } from './hex';
import { t } from './language';

export interface ChainResult {
  success: boolean;
  proofHash: string;
}

export interface ScoreCheck {
  matching: number;
  /** Player and day of every result that differs. */
  wrong: string[];
  /** Results whose number was erased with the player's account. */
  skipped: number;
}

/** The hash that the API records for a day (see verification.job.ts). */
export async function proofHash(
  inviteHash: string,
  address: string,
  day: number,
  value: number | null,
  salt: string,
): Promise<string> {
  const text = JSON.stringify([inviteHash, address, day, value, salt]);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return bytesToHex(new Uint8Array(digest));
}

/**
 * Checks for each recorded day that the number shown is the one that was
 * committed on Stellar, and that met or missed follows from it.
 */
export async function checkScore(
  challenge: Pick<Challenge, 'inviteHash' | 'creator' | 'opponent'>,
  target: bigint,
  read: (address: string, day: number) => Promise<ChainResult | null>,
): Promise<ScoreCheck> {
  const sides = [challenge.creator, challenge.opponent].filter((s) => s !== null);
  const checks = sides.flatMap((side) =>
    side.days.map(async (day, index) => {
      if (day.success === null) return 'open';
      const { address } = side;
      if (!address || !day.salt) return 'skipped';
      const result = await read(address, index);
      const hash = await proofHash(challenge.inviteHash, address, index, day.value, day.salt);
      const met = day.value !== null && BigInt(day.value) >= target;
      return result?.proofHash === hash && result.success === met && day.success === met
        ? 'matching'
        : t(`${side.name}, day ${index + 1}`, `${side.name}, ${index + 1}. gün`);
    }),
  );
  const results = await Promise.all(checks);
  return {
    matching: results.filter((r) => r === 'matching').length,
    skipped: results.filter((r) => r === 'skipped').length,
    wrong: results.filter((r) => !['open', 'skipped', 'matching'].includes(r)),
  };
}
