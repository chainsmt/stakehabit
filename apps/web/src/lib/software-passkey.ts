import { hexToBytes } from './hex';

/** User present and user verified. */
const FLAGS = 0x05;

const encode = (text: string) => new TextEncoder().encode(text);

function toBase64Url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

async function sha256(bytes: Uint8Array<ArrayBuffer>) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
}

/** WebCrypto signs as r and s, a Passkey as an ASN.1 sequence of both. */
export function toDer(signature: Uint8Array): Uint8Array {
  const integer = (bytes: Uint8Array) => {
    let start = 0;
    while (start < bytes.length - 1 && bytes[start] === 0) start++;
    const digits = [...bytes.subarray(start)];
    // A leading bit of 1 would make the number negative.
    if (digits[0]! >= 0x80) digits.unshift(0);
    return [0x02, digits.length, ...digits];
  };
  const body = [
    ...integer(signature.subarray(0, 32)),
    ...integer(signature.subarray(32)),
  ];
  return Uint8Array.from([0x30, body.length, ...body]);
}

/**
 * A Passkey that lives in this page's memory and asks nobody, for the scripted
 * players of the showcase. It signs like a real one, so the wallet contract
 * and our API check it in the same way. It is gone when the page closes.
 */
export async function createSoftwarePasskey() {
  const keys = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign', 'verify'],
  );
  const publicKey = await crypto.subtle.exportKey('spki', keys.publicKey);
  const id = toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const { origin, hostname } = window.location;

  const describe = (type: string, challenge: string) =>
    encode(JSON.stringify({ type, challenge, origin, crossOrigin: false }));
  const common = {
    id,
    rawId: id,
    type: 'public-key' as const,
    clientExtensionResults: {},
  };

  return {
    async startRegistration({ optionsJSON }: { optionsJSON: { challenge: string } }) {
      const clientData = describe('webauthn.create', optionsJSON.challenge);
      return {
        ...common,
        response: {
          clientDataJSON: toBase64Url(clientData),
          attestationObject: '',
          publicKey: toBase64Url(new Uint8Array(publicKey)),
        },
      };
    },
    async startAuthentication({ optionsJSON }: { optionsJSON: { challenge: string } }) {
      const clientData = describe('webauthn.get', optionsJSON.challenge);
      const authenticatorData = Uint8Array.from([
        ...(await sha256(encode(hostname))),
        FLAGS,
        ...hexToBytes('00000000'),
      ]);
      const signature = await crypto.subtle.sign(
        { name: 'ECDSA', hash: 'SHA-256' },
        keys.privateKey,
        Uint8Array.from([...authenticatorData, ...(await sha256(clientData))]),
      );
      return {
        ...common,
        response: {
          clientDataJSON: toBase64Url(clientData),
          authenticatorData: toBase64Url(authenticatorData),
          signature: toBase64Url(toDer(new Uint8Array(signature))),
        },
      };
    },
  };
}
