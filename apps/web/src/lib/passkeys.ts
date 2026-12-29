import { createDefaultContext, createWebAuthnSigner } from 'smart-account-kit';
import { api, type Passkey } from './api';
import { WEBAUTHN_VERIFIER } from './config';
import { getKit, requireSuccess, storage } from './kit';
import { t } from './language';

/** Stored on Stellar, where everyone can read it. */
const RULE_NAME = 'Backup Passkey';

/**
 * Asks twice: to create the new Passkey, and to approve it with this one.
 * The backup gets a wallet rule of its own. A second signer in the first rule
 * would be wrong, because then every transaction needs both Passkeys.
 */
export async function addBackupPasskey(name: string): Promise<void> {
  const kit = getKit();
  const birth = await getBirth();
  const { credentialId, publicKey } = await kit.credentials.create({
    nickname: name,
  });
  // This device keeps using its own Passkey.
  await storage.delete(credentialId);
  const signer = createWebAuthnSigner(
    WEBAUTHN_VERIFIER,
    publicKey,
    credentialId,
  );
  const transaction = await kit.rules.add(
    createDefaultContext(),
    RULE_NAME,
    [signer],
    new Map(),
  );
  requireSuccess(await kit.signAndSubmitAdmin(transaction));
  await api.addPasskey({ credentialId, name, birth });
}

async function getBirth() {
  const { credentialId } = getKit();
  const saved = credentialId ? await storage.get(credentialId) : null;
  if (
    !saved?.birthWasmHash ||
    !saved.creationTransactionHash ||
    !saved.creationLedger ||
    !saved.birthConstructorArgsHash
  ) {
    throw new Error(t('Sign out and in again before you add a backup.', 'Yedek eklemeden önce çıkış yapıp yeniden giriş yap.'));
  }
  return {
    birthWasmHash: saved.birthWasmHash,
    creationTransactionHash: saved.creationTransactionHash,
    creationLedger: saved.creationLedger,
    birthConstructorArgsHash: saved.birthConstructorArgsHash,
  };
}

export async function removePasskey(passkey: Passkey): Promise<void> {
  const kit = getKit();
  requireSuccess(
    await kit.signAndSubmitAdmin(await kit.rules.remove(passkey.ruleId)),
  );
  await api.removePasskey(passkey.credentialId);
}

/** The Passkey that this device signs with. */
export function isCurrent({ credentialId }: Passkey): boolean {
  return getKit().credentialId === credentialId;
}
