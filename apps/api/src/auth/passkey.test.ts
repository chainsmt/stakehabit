import type { AuthenticationResponseJSON } from '@simplewebauthn/server';
import { describe, expect, it } from 'vitest';
import { describePasskey } from './passkey.js';

const encode = (data: string | Uint8Array) => Buffer.from(data).toString('base64url');

function response(clientDataJSON: string): AuthenticationResponseJSON {
  const id = encode(new Uint8Array(32));
  const authenticatorData = new Uint8Array(37);
  authenticatorData[32] = 0x01;
  return {
    id,
    rawId: id,
    type: 'public-key',
    clientExtensionResults: {},
    response: {
      clientDataJSON,
      authenticatorData: encode(authenticatorData),
      signature: encode('signature'),
    },
  };
}

describe('describePasskey', () => {
  it('reports the origin and the flags, but not the challenge', () => {
    const text = describePasskey(
      response(encode(JSON.stringify({ type: 'webauthn.get', origin: 'android:apk-key-hash:x', challenge: 'secret' }))),
    );
    expect(JSON.parse(text)).toEqual({
      type: 'webauthn.get',
      origin: 'android:apk-key-hash:x',
      flags: 1,
      idBytes: 32,
    });
  });

  it('survives a response that is not JSON', () => {
    expect(describePasskey(response(encode('nope')))).toBe('unreadable response');
  });
});
