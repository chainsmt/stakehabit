import {
  verifyAuthenticationResponse,
  type AuthenticationResponseJSON,
} from '@simplewebauthn/server';

/** Encodes an uncompressed P-256 key (0x04, x, y) as a COSE ES256 key. */
export function toCoseKey(publicKey: Uint8Array): Uint8Array<ArrayBuffer> {
  if (publicKey.length !== 65 || publicKey[0] !== 4) {
    throw new Error('Expected an uncompressed P-256 public key');
  }
  return Uint8Array.from([
    ...[0xa5, 0x01, 0x02, 0x03, 0x26, 0x20, 0x01, 0x21, 0x58, 0x20],
    ...publicKey.subarray(1, 33),
    ...[0x22, 0x58, 0x20],
    ...publicKey.subarray(33),
  ]);
}

export async function verifyPasskey(options: {
  response: AuthenticationResponseJSON;
  nonce: string;
  origin: string;
  publicKey: Uint8Array;
}): Promise<boolean> {
  const { verified } = await verifyAuthenticationResponse({
    response: options.response,
    expectedChallenge: options.nonce,
    expectedOrigin: options.origin,
    expectedRPID: new URL(options.origin).hostname,
    requireUserVerification: true,
    // Replay is prevented by the single-use nonce, not by the counter.
    credential: {
      id: options.response.id,
      publicKey: toCoseKey(options.publicKey),
      counter: 0,
    },
  });
  return verified;
}

/**
 * What the browser and the authenticator reported, for the log of a refused
 * sign-in. Leaves out the signature, the challenge, and the credential ID.
 */
export function describePasskey(response: AuthenticationResponseJSON): string {
  try {
    const data = Buffer.from(response.response.authenticatorData, 'base64url');
    const client = JSON.parse(
      Buffer.from(response.response.clientDataJSON, 'base64url').toString(),
    ) as { type?: unknown; origin?: unknown };
    return JSON.stringify({
      type: String(client.type).slice(0, 40),
      origin: String(client.origin).slice(0, 120),
      flags: data[32],
      idBytes: Buffer.from(response.id, 'base64url').length,
    });
  } catch {
    return 'unreadable response';
  }
}
