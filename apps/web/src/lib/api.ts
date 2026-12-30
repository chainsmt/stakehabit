import type { TokenCode } from './config';
import { getLanguage, t } from './language';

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
  /**
   * Contract that counts the days the players sign. Null in older challenges,
   * where our server records the results.
   */
  referee: string | null;
}

/** Shows our server which number belongs to a signed check-in. */
export interface SignedDay {
  day: number;
  salt: string;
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
  text: { en: string; tr: string };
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

/** What people would start after a practice round. */
export type SurveyChoice = 'duel' | 'deposit' | 'neither';
export type SurveyResults = Record<SurveyChoice, number> & { total: number };

/** Messages of the API that a person can run into. */
const TURKISH_ERRORS: Record<string, string> = {
  'A name is required': 'Bir ad gerekli',
  'Challenge not found': 'Düello bulunamadı',
  'Too many requests. Try again in a minute.': 'Çok fazla istek geldi. Bir dakika sonra tekrar dene.',
  'Finish a practice round first': 'Önce bir deneme turu bitir',
  'Practice is not available': 'Deneme turu şu an kapalı',
  'Sign in first': 'Önce giriş yap',
  'Sign-in request expired': 'Giriş isteğinin süresi doldu',
  'The database is unavailable': 'Veritabanına ulaşılamıyor',
  'The demo is not available': 'Demo şu an kapalı',
  'The practice opponent could not join. Try again.':
    'Otomatik rakip katılamadı. Tekrar dene.',
  'The server could not complete the request. Try again.':
    'Sunucu isteği tamamlayamadı. Tekrar dene.',
  'There is no open day to check in for': 'Şu an sonuç girilecek açık bir gün yok',
  'This number is not signed on Stellar':
    "Bu sayının imzası Stellar'da görünmüyor. Tekrar dene.",
  'Your Passkey could not be checked in this browser. Open this page in Chrome or Safari and try again.':
    "Passkey'in bu tarayıcıda doğrulanamadı. Bu sayfayı Chrome ya da Safari'de açıp tekrar dene.",
  'This Passkey is new here': 'Bu Passkey burada yeni. Adını yazıp tekrar dene.',
  'You are not part of this challenge': 'Bu düelloda değilsin',
  'Your stake is not on Stellar yet': "Yatırdığın miktar henüz Stellar'da görünmüyor",
};

/** Practice rounds have fixed English terms, which the contract has a hash of. */
function translatePractice(challenge: Challenge): Challenge {
  if (!challenge.practice || getLanguage() === 'en') return challenge;
  return {
    ...challenge,
    title: 'Deneme turu',
    description:
      'Her gün bir dakika sürer. Otomatik rakip birinci gün hedefi tutturur, ikinci gün kaçırır.',
    targetUnit: 'şınav',
    opponent: challenge.opponent && {
      ...challenge.opponent,
      name: 'Otomatik rakip',
    },
  };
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
  /** Of a player in the showcase. Everybody else has a cookie. */
  token?: string,
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    ...(body !== undefined && { body: JSON.stringify(body) }),
    ...(token && { credentials: 'omit' }),
  });
  const text = await response.text();
  if (!response.ok) {
    let message = 'The server could not complete the request. Try again.';
    try {
      message = (JSON.parse(text) as { message?: string }).message ?? message;
    } catch {
      // Not a JSON error, keep the general message.
    }
    throw new ApiError(
      response.status,
      t(message, TURKISH_ERRORS[message] ?? message),
    );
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
      language: getLanguage(),
    }),
  unsubscribe: (endpoint: string) =>
    request<void>('/notifications/subscriptions', { endpoint }, 'DELETE'),
  rename: (name: string) => request<User>('/users/me', { name }, 'PATCH'),
  closeAccount: () => request<void>('/users/me', undefined, 'DELETE'),
  challenges: () => 
    request<Challenge[]>('/challenges').then((all) =>
      all.map(translatePractice),
    ),
  challenge: (id: string) => 
    request<Challenge>(`/challenges/${id}`).then(translatePractice),
  checkIn: (
    id: string,
    body: { value: number; note: string; signed?: SignedDay | undefined },
  ) =>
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
  surveyResults: () => request<SurveyResults>('/survey'),
  surveyAnswer: () =>
    request<{ choice: SurveyChoice | null }>('/survey/answer'),
  sendFeedback: (body: { message: string; mayQuote: boolean; name: string }) =>
    request<void>('/feedback', body),
  answerSurvey: (choice: SurveyChoice) =>
    request<SurveyResults>('/survey/answer', { choice }, 'PUT'),
};

/** What one scripted player of the showcase can do (see lib/showcase.ts). */
export const showcaseApi = {
  available: () => request<{ available: boolean }>('/showcase'),
  signIn: (body: {
    address: string;
    nonce: string;
    name: string;
    response: unknown;
  }) => request<{ token: string; user: User }>('/showcase/sessions', body),
  start: (token: string, inviteHash: string) =>
    request<{ draft: Draft; input: NewChallenge; now: string }>(
      '/showcase',
      { inviteHash },
      'POST',
      token,
    ),
  challenge: (token: string, id: string) =>
    request<Challenge>(`/challenges/${id}`, undefined, 'GET', token),
  checkIn: (token: string, id: string, value: number, signed?: SignedDay) =>
    request<void>(`/challenges/${id}/checkins/today`, { value, signed }, 'PUT', token),
};
