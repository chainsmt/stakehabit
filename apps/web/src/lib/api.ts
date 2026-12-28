import type { TokenCode } from './config';

export interface User {
  id: string;
  name: string;
  address: string;
}

export interface Day {
  value: number | null;
  note: string;
  /** Null until the result is recorded on Stellar. */
  success: boolean | null;
  /** For recomputing the hash on Stellar. Null when there is no result yet. */
  salt?: string | null;
}

export interface Side {
  name: string;
  /** Null after the person closed their account. */
  address?: string | null;
  successfulDays: number;
  isYou: boolean;
  days: Day[];
}

export interface Terms {
  id: string;
  contractAddress: string;
  /** Identifies the challenge in the contract. */
  inviteHash: string;
  title: string;
  description: string;
  category: string;
  dailyTarget: number;
  targetUnit: string;
  durationDays: number;
  /** In the smallest unit. */
  stakeAmount: string;
  token: TokenCode;
  status: 'draft' | 'open' | 'active' | 'settled' | 'cancelled';
  joinDeadline: string | null;
  startAt: string | null;
  endAt: string | null;
  /** Against our own account, with one-minute days. */
  practice: boolean;
}

export interface Challenge extends Terms {
  creator: Side;
  opponent: Side | null;
}

export interface Invite extends Terms {
  creator: { name: string };
}

export interface Movement {
  id: string;
  kind: 'stake' | 'refund' | 'win';
  /** In the smallest unit, negative when it left the wallet. */
  amount: string;
  token: TokenCode;
  challenge: { id: string; title: string };
  txHash: string;
  occurredAt: string;
}

/** One line of a challenge's record on Stellar. */
export interface PublicRecord {
  id: string;
  text: string;
  txHash: string;
  occurredAt: string;
}

/** A payout whose transfer failed, waiting in the contract. */
export interface HeldPayout {
  contractAddress: string;
  token: TokenCode;
  amount: string;
}

/** Public facts about how a wallet was created. The device verifies them. */
export interface WalletBirth {
  birthWasmHash: string;
  creationTransactionHash: string;
  creationLedger: number;
  birthConstructorArgsHash: string;
}

export interface Passkey {
  /** The wallet rule that lets this Passkey approve everything alone. */
  ruleId: number;
  credentialId: string;
  /** Hex. */
  publicKey: string;
  /** Null for the Passkey that created the wallet. */
  name: string | null;
  birth: WalletBirth | null;
}

/** What the contract needs besides the terms. */
export interface Draft {
  id: string;
  termsHash: string;
  contractAddress: string;
}

export interface NewChallenge {
  title: string;
  description: string;
  category: string;
  dailyTarget: number;
  targetUnit: string;
  durationDays: number;
  token: TokenCode;
  stakeAmount: string;
  timezone: string;
  utcOffsetSeconds: number;
  inviteHash: string;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(
  path: string,
  body?: unknown,
  method = body === undefined ? 'GET' : 'POST',
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    ...(body !== undefined && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });
  const text = await response.text();
  if (!response.ok) {
    let message = 'The server could not complete the request. Try again.';
    try {
      message = (JSON.parse(text) as { message?: string }).message ?? message;
    } catch {
      // Not a JSON error, keep the general message.
    }
    throw new ApiError(response.status, message);
  }
  return (text ? JSON.parse(text) : undefined) as T;
}

export const api = {
  me: () => request<User>('/auth/me'),
  nonce: () => request<{ nonce: string }>('/auth/challenge', {}),
  verify: (body: {
    address?: string;
    nonce: string;
    name?: string;
    response: unknown;
  }) => request<User>('/auth/verify', body),
  signOut: () => request<void>('/auth/logout', {}),
  transactions: () => request<Movement[]>('/wallet/me/transactions'),
  heldPayouts: () => request<HeldPayout[]>('/wallet/me/claimable'),
  passkeys: () => request<Passkey[]>('/wallet/me/passkeys'),
  addPasskey: (body: {
    credentialId: string;
    name: string;
    birth: WalletBirth;
  }) => request<void>('/wallet/me/passkeys', body),
  removePasskey: (credentialId: string) =>
    request<void>(`/wallet/me/passkeys/${credentialId}`, undefined, 'DELETE'),
  pushKey: () => request<{ publicKey: string | null }>('/notifications/key'),
  subscribe: (subscription: PushSubscriptionJSON) =>
    request<void>('/notifications/subscriptions', {
      endpoint: subscription.endpoint,
      keys: subscription.keys,
    }),
  unsubscribe: (endpoint: string) =>
    request<void>('/notifications/subscriptions', { endpoint }, 'DELETE'),
  rename: (name: string) => request<User>('/users/me', { name }, 'PATCH'),
  closeAccount: () => request<void>('/users/me', undefined, 'DELETE'),
  challenges: () => request<Challenge[]>('/challenges'),
  challenge: (id: string) => request<Challenge>(`/challenges/${id}`),
  checkIn: (id: string, body: { value: number; note: string }) =>
    request<void>(`/challenges/${id}/checkins/today`, body, 'PUT'),
  invite: (id: string) => request<Invite>(`/invites/${id}`),
  createDraft: (body: NewChallenge) =>
    request<Draft>('/challenges', body),
  challengeRecord: (id: string) =>
    request<PublicRecord[]>(`/challenges/${id}/transactions`),
  practice: () => request<{ available: boolean }>('/practice'),
  startPractice: (inviteHash: string) =>
    request<{ draft: Draft; input: NewChallenge }>('/practice', { inviteHash }),
  callOpponent: (id: string, inviteSecret: string) =>
    request<void>(`/practice/${id}/opponent`, { inviteSecret }),
};
