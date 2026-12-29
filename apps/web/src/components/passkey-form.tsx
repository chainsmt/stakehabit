'use client';

import { useState } from 'react';
import { useAction } from '@/lib/use-action';
import { Button } from './button';
import { ErrorMessage, Field } from './field';
import { LegalLinks } from './legal-links';
import { useWallet } from './wallet-provider';
import { t } from '@/lib/language';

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
        label={t('Your name', 'Adın')}
        required
        pattern=".*\S.*"
        maxLength={40}
        autoComplete="nickname"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Button type="submit" disabled={busy} className="mt-4 w-full">
        {pending === 'create'
          ? t('Creating your wallet', 'Cüzdanın oluşturuluyor')
          : t('Create wallet with a Passkey', 'Passkey ile cüzdan oluştur')}
      </Button>
      <Button
        type="button"
        variant="secondary"
        disabled={busy}
        className="mt-3 w-full"
        onClick={() => void run('signIn', () => signIn(name.trim()))}
      >
        {pending === 'signIn' ? t('Signing in', 'Giriş yapılıyor') : t('Sign in with a Passkey', 'Passkey ile giriş yap')}
      </Button>
      <ErrorMessage>{error}</ErrorMessage>
      <p className="mt-4 text-muted">
        {t('StakeHabit runs on Stellar Testnet, so stakes have no real value. If you lose every Passkey of a wallet, you lose the wallet, so add a backup after you create it. By continuing, you accept these terms:', 'StakeHabit Stellar Testnet üzerinde çalışır, yatırılanların gerçek değeri yoktur. Bir cüzdanın bütün Passkey anahtarlarını kaybedersen cüzdanı da kaybedersin, bu yüzden oluşturduktan sonra bir yedek ekle. Devam ederek şunları kabul edersin:')}{' '}
        <LegalLinks />.
      </p>
    </form>
  );
}
