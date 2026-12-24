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
import { getKit, requireSuccess } from '@/lib/kit';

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

/** Restores a session only when the wallet and the server agree on it. */
async function restore(): Promise<User | null> {
  const wallet = await getKit().connectWallet();
  if (!wallet) return null;
  try {
    const user = await api.me();
    return user.address === wallet.contractId ? user : null;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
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

export function WalletProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>();

  useEffect(() => {
    restore()
      .then(setUser)
      .catch((error) => {
        console.error('Could not restore the session', error);
        setUser(null);
      });
  }, []);

  const create = useCallback(async (name: string) => {
    const wallet = await getKit().createWallet('StakeHabit', name, {
      autoSubmit: true,
      authenticatorSelection: { residentKey: 'required' },
    });
    requireSuccess(wallet.submitResult);
    setUser(await openSession(wallet.contractId, wallet.credentialId, name));
  }, []);

  const signIn = useCallback(async (name: string) => {
    const wallet = await getKit().connectWallet({ fresh: true });
    if (!wallet) throw new Error('No wallet was found for this Passkey.');
    setUser(await openSession(wallet.contractId, wallet.credentialId, name));
  }, []);

  const signOut = useCallback(async () => {
    await api.signOut();
    await getKit().disconnect();
    setUser(null);
  }, []);

  const rename = useCallback(
    async (name: string) => setUser(await api.rename(name)),
    [],
  );

  const closeAccount = useCallback(async () => {
    await api.closeAccount();
    await getKit().disconnect();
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
