'use client';

import { startAuthentication } from '@simplewebauthn/browser';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, ApiError, type User } from '@/lib/api';
import { hexToBytes } from '@/lib/hex';
import { turnOffPush } from '@/lib/push';
import { t } from '@/lib/language';

/** Loaded when it is needed, because it is most of the app's code. */
const loadKit = () => import('@/lib/kit');

interface Wallet {
  /** Undefined while the stored session is being restored. */
  user: User | null | undefined;
  create: (name: string) => Promise<void>;
  signIn: (name: string) => Promise<void>;
  signOut: () => Promise<void>;
  rename: (name: string) => Promise<void>;
  closeAccount: () => Promise<void>;
}

const WalletContext = createContext<Wallet | null>(null);

/**
 * Restores a session only when the wallet and the server agree on it. Asks the
 * server first, so visitors without a session never load the wallet code.
 */
async function restore(): Promise<User | null> {
  let user: User;
  try {
    user = await api.me();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
  const wallet = await (await loadKit()).getKit().connectWallet();
  return wallet?.contractId === user.address ? user : null;
}

/** A busy Stellar node must not sign anybody out. */
async function retry<T>(action: () => Promise<T>, attempts = 3): Promise<T> {
  try {
    return await action();
  } catch (error) {
    if (attempts === 1) throw error;
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    return retry(action, attempts - 1);
  }
}

async function openSession(
  address: string,
  credentialId: string,
  name: string,
): Promise<User> {
  const { nonce } = await api.nonce();
  const response = await startAuthentication({
    optionsJSON: {
      challenge: nonce,
      allowCredentials: [{ id: credentialId, type: 'public-key' }],
      userVerification: 'required',
    },
  });
  return api.verify({ address, nonce, response, ...(name && { name }) });
}

/** Signs in with a Passkey that the server knows. Null when it does not. */
async function reopenSession(): Promise<User | null> {
  const { nonce } = await api.nonce();
  const response = await startAuthentication({
    optionsJSON: { challenge: nonce, userVerification: 'required' },
  });
  let user: User;
  try {
    user = await api.verify({ nonce, response });
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
  const { getKit, storage } = await loadKit();
  const credentialId = response.id;
  if (!(await storage.get(credentialId))) {
    await recognizeBackup(user.address, credentialId);
  }
  await getKit().connectWallet({ contractId: user.address, credentialId });
  return user;
}

/**
 * The kit finds a wallet by the Passkey that created it. For a backup it
 * needs this record, and it still checks the wallet and the signer on Stellar.
 */
async function recognizeBackup(contractId: string, credentialId: string) {
  const passkeys = await api.passkeys();
  const passkey = passkeys.find((p) => p.credentialId === credentialId);
  if (!passkey?.birth) return;
  const { storage } = await loadKit();
  await storage.save({
    ...passkey.birth,
    credentialId,
    publicKey: hexToBytes(passkey.publicKey),
    contractId,
    createdAt: Date.now(),
    isPrimary: false,
    contextRuleId: passkey.ruleId,
    associationVerified: true,
    deploymentStatus: 'deployed',
  });
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>();

  useEffect(() => {
    retry(restore)
      .then(setUser)
      .catch((error) => {
        console.error('Could not restore the session', error);
        setUser(null);
      });
  }, []);

  const create = useCallback(async (name: string) => {
    const { getKit, requireSuccess } = await loadKit();
    const wallet = await getKit().createWallet('StakeHabit', name, {
      autoSubmit: true,
      authenticatorSelection: { residentKey: 'required' },
    });
    requireSuccess(wallet.submitResult);
    setUser(await openSession(wallet.contractId, wallet.credentialId, name));
  }, []);

  const signIn = useCallback(async (name: string) => {
    const known = await reopenSession();
    if (known) {
      setUser(known);
      return;
    }
    // The wallet exists on Stellar, but has no account here.
    const wallet = await (await loadKit()).getKit().connectWallet({ fresh: true });
    if (!wallet) throw new Error(t('No wallet was found for this Passkey.', 'Bu Passkey için cüzdan bulunamadı.'));
    setUser(await openSession(wallet.contractId, wallet.credentialId, name));
  }, []);

  const signOut = useCallback(async () => {
    await turnOffPush().catch((error) =>
      console.error('Could not turn off reminders', error),
    );
    await api.signOut();
    await (await loadKit()).getKit().disconnect();
    setUser(null);
  }, []);

  const rename = useCallback(
    async (name: string) => setUser(await api.rename(name)),
    [],
  );

  const closeAccount = useCallback(async () => {
    await api.closeAccount();
    await (await loadKit()).getKit().disconnect();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, create, signIn, signOut, rename, closeAccount }),
    [user, create, signIn, signOut, rename, closeAccount],
  );
  return <WalletContext value={value}>{children}</WalletContext>;
}

export function useWallet(): Wallet {
  const wallet = useContext(WalletContext);
  if (!wallet) throw new Error('useWallet needs a WalletProvider');
  return wallet;
}
