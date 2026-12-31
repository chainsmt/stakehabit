import {
  IndexedDBStorage,
  SmartAccountKit,
  type SmartAccountConfig,
  type TransactionResult,
} from 'smart-account-kit';
import {
  ACCOUNT_WASM_HASH,
  NETWORK_PASSPHRASE,
  RPC_URL,
  WEBAUTHN_VERIFIER,
} from './config';
import { t } from './language';
import { startAuthentication, startRegistration } from './passkey-prompt';
import { patient } from './patient-rpc';

let kit: SmartAccountKit | undefined;
export const storage = new IndexedDBStorage();

/** Browser only: Passkeys and stored sessions need the window. */
export function getKit(): SmartAccountKit {
  kit ??= createKit({ storage });
  return kit;
}

export function createKit(
  options: Pick<SmartAccountConfig, 'storage' | 'webAuthn'>,
): SmartAccountKit {
  const kit = new SmartAccountKit({
    rpcUrl: RPC_URL,
    networkPassphrase: NETWORK_PASSPHRASE,
    accountWasmHash: ACCOUNT_WASM_HASH,
    webauthnVerifierAddress: WEBAUTHN_VERIFIER,
    relayerUrl: `${window.location.origin}/api/relay`,
    rpName: 'StakeHabit',
    // The kit's own copy of this library is older and has narrower types. With
    // ours, every prompt can be cancelled in one place.
    webAuthn: { startAuthentication, startRegistration } as SmartAccountConfig['webAuthn'],
    ...options,
  });
  patient(kit.rpc);
  return kit;
}

/** Returns the transaction hash, or throws when the transaction failed. */
export function requireSuccess(result: TransactionResult | undefined): string {
  if (!result) throw new Error(t('The transaction was not submitted.', 'İşlem gönderilmedi.'));
  if (!result.success) throw result.error;
  return result.hash;
}
