import {
  IndexedDBStorage,
  SmartAccountKit,
  type TransactionResult,
} from 'smart-account-kit';
import {
  ACCOUNT_WASM_HASH,
  NETWORK_PASSPHRASE,
  RPC_URL,
  WEBAUTHN_VERIFIER,
} from './config';

let kit: SmartAccountKit | undefined;

/** Browser only: Passkeys and stored sessions need the window. */
export function getKit(): SmartAccountKit {
  kit ??= new SmartAccountKit({
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
    accountWasmHash: ACCOUNT_WASM_HASH,
    webauthnVerifierAddress: WEBAUTHN_VERIFIER,
    relayerUrl: `${window.location.origin}/api/relay`,
    rpName: 'StakeHabit',
    storage: new IndexedDBStorage(),
  });
  return kit;
}

/** Returns the transaction hash, or throws when the transaction failed. */
export function requireSuccess(result: TransactionResult | undefined): string {
  if (!result) throw new Error('The transaction was not submitted.');
  if (!result.success) throw result.error;
  return result.hash;
}

export function describeError(error: unknown): string {
  const chain: unknown[] = [];
  for (let e = error; e instanceof Error; e = e.cause) chain.push(e.name);
  if (chain.includes('NotAllowedError')) {
    return 'The Passkey request was cancelled or timed out. Try again.';
  }
  return error instanceof Error
    ? error.message
    : 'Something went wrong. Try again.';
}
