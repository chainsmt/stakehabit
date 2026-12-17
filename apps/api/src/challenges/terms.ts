import { createHash } from 'node:crypto';
import { z } from 'zod';
import { TESTNET_TOKENS } from '../config.js';

export const CATEGORIES = ['fitness', 'reading', 'study', 'health', 'other'];

const UNIT = 10_000_000n;
/** Same limits as the deployed contract. */
const LIMITS = {
  XLM: { min: UNIT, max: 100n * UNIT },
  USDC: { min: UNIT, max: 20n * UNIT },
};

export const createSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    description: z.string().trim().max(500).default(''),
    category: z.enum(CATEGORIES),
    dailyTarget: z.number().int().min(1).max(1_000_000),
    targetUnit: z.string().trim().min(1).max(20),
    durationDays: z.number().int().min(1).max(30),
    token: z.enum(['XLM', 'USDC']),
    /** In the smallest unit. */
    stakeAmount: z.string().regex(/^\d{1,20}$/),
    timezone: z.string().max(64),
    utcOffsetSeconds: z.number().int().min(-50_400).max(50_400),
    inviteHash: z.string().regex(/^[0-9a-f]{64}$/),
  })
  .refine(
    ({ token, stakeAmount }) => {
      const stake = BigInt(stakeAmount);
      return stake >= LIMITS[token].min && stake <= LIMITS[token].max;
    },
    { path: ['stakeAmount'], message: 'Outside the stake limits' },
  );

export type CreateInput = z.output<typeof createSchema>;

/** Binds the off-chain details to the on-chain challenge. */
export function hashTerms(
  terms: Pick<
    CreateInput,
    'title' | 'description' | 'category' | 'targetUnit'
  >,
): string {
  const { title, description, category, targetUnit } = terms;
  return createHash('sha256')
    .update(JSON.stringify([title, description, category, targetUnit]))
    .digest('hex');
}

export function tokenCode(address: string): string {
  const entry = Object.entries(TESTNET_TOKENS).find(([, a]) => a === address);
  return entry?.[0] ?? address;
}
