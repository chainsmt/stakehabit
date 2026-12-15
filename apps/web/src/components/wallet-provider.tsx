'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getKit, requireSuccess } from '@/lib/kit';

interface Wallet {
  /** Undefined while the stored session is being restored. */
  address: string | null | undefined;
  create: (name: string) => Promise<void>;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
}

const WalletContext = createContext<Wallet | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [address, setAddress] = useState<string | null>();

  useEffect(() => {
    getKit()
      .connectWallet()
      .then((wallet) => setAddress(wallet?.contractId ?? null))
      .catch((error) => {
        console.error('Could not restore the wallet session', error);
        setAddress(null);
      });
  }, []);

  const create = useCallback(async (name: string) => {
    const wallet = await getKit().createWallet('StakeHabit', name, {
      autoSubmit: true,
      authenticatorSelection: { residentKey: 'required' },
    });
    requireSuccess(wallet.submitResult);
    setAddress(wallet.contractId);
  }, []);

  const signIn = useCallback(async () => {
    const wallet = await getKit().connectWallet({ fresh: true });
    if (!wallet) throw new Error('No wallet was found for this Passkey.');
    setAddress(wallet.contractId);
  }, []);

  const signOut = useCallback(async () => {
    await getKit().disconnect();
    setAddress(null);
  }, []);

  const value = useMemo(
    () => ({ address, create, signIn, signOut }),
    [address, create, signIn, signOut],
  );
  return <WalletContext value={value}>{children}</WalletContext>;
}

export function useWallet(): Wallet {
  const wallet = useContext(WalletContext);
  if (!wallet) throw new Error('useWallet needs a WalletProvider');
  return wallet;
}
