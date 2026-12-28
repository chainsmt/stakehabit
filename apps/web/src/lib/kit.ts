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
export const storage = new IndexedDBStorage();

/** Browser only: Passkeys and stored sessions need the window. */
export function getKit(): SmartAccountKit {
  kit ??= new SmartAccountKit({
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
    accountWasmHash: ACCOUNT_WASM_HASH,
    webauthnVerifierAddress: WEBAUTHN_VERIFIER,
    relayerUrl: `${window.location.origin}/api/relay`,
    rpName: 'StakeHabit',
    storage,
  });
  return kit;
}

/** Returns the transaction hash, or throws when the transaction failed. */
export function requireSuccess(result: TransactionResult | undefined): string {
  if (!result) throw new Error('The transaction was not submitted.');
  if (!result.success) throw result.error;
  return result.hash;
}

/** StakeHabit contract errors a person can run into, by code. */
const CONTRACT_ERRORS: Record<string, string> = {
  3: 'New challenges are paused right now. Existing stakes are safe.',
  11: 'This invitation has expired.',
  12: 'This invitation link is not valid. Ask your friend for the full link.',
  13: 'You cannot join your own challenge. Send the link to a friend.',
  19: 'Daily results are still being recorded. Try again in a few minutes.',
  20: 'There is nothing to claim.',
};

export function describeError(error: unknown): string {
  for (let e = error; e instanceof Error; e = e.cause) {
    if (e.name === 'NotAllowedError') {
      return 'The Passkey request was cancelled or timed out. Try again.';
    }
    const code = /Error\(Contract, #(\d+)\)/.exec(e.message)?.[1];
    if (code) {
      return (
        CONTRACT_ERRORS[code] ??
        `The contract rejected this action (code ${code}). Reload the page and try again.`
      );
    }
  }
  // Stellar RPC errors are plain objects with a message.
  const { message } = (error ?? {}) as { message?: unknown };
  return typeof message === 'string' && message
    ? message
    : 'Something went wrong. Try again.';
}
