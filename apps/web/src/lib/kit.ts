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

/** StakeHabit contract errors a person can run into, by code. */
const getContractErrors = (): Record<string, string> => ({
  3: t('New challenges are paused right now. Existing stakes are safe.', 'Yeni düellolar şu an durduruldu. Yatırılmış olanlar güvende.'),
  11: t('This invitation has expired.', 'Bu davetin süresi doldu.'),
  12: t('This invitation link is not valid. Ask your friend for the full link.', 'Bu davet linki geçerli değil. Arkadaşından tam linki iste.'),
  13: t('You cannot join your own challenge. Send the link to a friend.', 'Kendi düellona katılamazsın. Linki bir arkadaşına gönder.'),
  19: t('Daily results are still being recorded. Try again in a few minutes.', 'Günlük sonuçlar hâlâ kaydediliyor. Birkaç dakika sonra tekrar dene.'),
  20: t('There is nothing to claim.', 'Alınacak bir şey yok.'),
});

export function describeError(error: unknown): string {
  for (let e = error; e instanceof Error; e = e.cause) {
    if (e.name === 'NotAllowedError') {
      return t('The Passkey request was cancelled or timed out. Try again.', 'Passkey isteği iptal edildi ya da süresi doldu. Tekrar dene.');
    }
    const code = /Error\(Contract, #(\d+)\)/.exec(e.message)?.[1];
    if (code) {
      return (
        getContractErrors()[code] ??
        t(
          `The contract rejected this action (code ${code}). Reload the page and try again.`,
          `Sözleşme bu işlemi reddetti (kod ${code}). Sayfayı yenileyip tekrar dene.`,
        )
      );
    }
  }
  // Stellar RPC errors are plain objects with a message.
  const { message } = (error ?? {}) as { message?: unknown };
  return typeof message === 'string' && message
    ? message
    : t('Something went wrong. Try again.', 'Bir sorun oluştu. Tekrar dene.');
}
