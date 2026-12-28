import { bytesToHex, hexToBytes } from './hex';

const key = (challengeId: string) => `stakehabit:invite:${challengeId}`;

export async function createInviteSecret() {
  const secret = crypto.getRandomValues(new Uint8Array(32));
  const hash = await crypto.subtle.digest('SHA-256', secret);
  return {
    secret: bytesToHex(secret),
    hash: bytesToHex(new Uint8Array(hash)),
  };
}

/** The secret is kept only on this device and in the link. */
export function saveInviteSecret(challengeId: string, secret: string) {
  localStorage.setItem(key(challengeId), secret);
}

export function getInviteSecret(challengeId: string): string | null {
  return localStorage.getItem(key(challengeId));
}

export function getInviteLink(challengeId: string): string | null {
  const secret = getInviteSecret(challengeId);
  // Browsers never send the part after # to a server.
  return secret && `${window.location.origin}/join/${challengeId}#${secret}`;
}

export function parseInviteSecret(fragment: string): Uint8Array | null {
  const secret = fragment.replace(/^#/, '');
  return /^[0-9a-f]{64}$/.test(secret) ? hexToBytes(secret) : null;
}
