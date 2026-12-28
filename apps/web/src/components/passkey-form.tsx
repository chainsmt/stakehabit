'use client';

import { useState } from 'react';
import { useAction } from '@/lib/use-action';
import { Button } from './button';
import { ErrorMessage, Field } from './field';
import { LegalLinks } from './legal-links';
import { useWallet } from './wallet-provider';

export function PasskeyForm() {
  const { user, create, signIn } = useWallet();
  const { pending, error, run } = useAction();
  const [name, setName] = useState('');
  const busy = pending !== null || user !== null;

  return (
    <form
      className="max-w-md"
      onSubmit={(event) => {
        event.preventDefault();
        void run('create', () => create(name.trim()));
      }}
    >
      <Field
        label="Your name"
        required
        pattern=".*\S.*"
        maxLength={40}
        autoComplete="nickname"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Button type="submit" disabled={busy} className="mt-4 w-full">
        {pending === 'create'
          ? 'Creating your wallet'
          : 'Create wallet with a Passkey'}
      </Button>
      <Button
        type="button"
        variant="secondary"
        disabled={busy}
        className="mt-3 w-full"
        onClick={() => void run('signIn', () => signIn(name.trim()))}
      >
        {pending === 'signIn' ? 'Signing in' : 'Sign in with a Passkey'}
      </Button>
      <ErrorMessage>{error}</ErrorMessage>
      <p className="mt-4 text-muted">
        StakeHabit runs on Stellar Testnet, so stakes have no real value. If
        you lose every Passkey of a wallet, you lose the wallet, so add a
        backup after you create it. By continuing, you accept the <LegalLinks />.
      </p>
    </form>
  );
}
