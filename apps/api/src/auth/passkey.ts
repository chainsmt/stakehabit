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
