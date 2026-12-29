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
import { t } from './language';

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
  if (!result) throw new Error(t('The transaction was not submitted.', 'İşlem gönderilmedi.'));
  if (!result.success) throw result.error;
  return result.hash;
}
