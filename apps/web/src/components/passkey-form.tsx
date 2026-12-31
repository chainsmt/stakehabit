'use client';

import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { useAction } from '@/lib/use-action';
import { Button } from './button';
import { ErrorMessage, Field } from './field';
import { LegalLinks } from './legal-links';
import { OpenElsewhere } from './open-elsewhere';
import { PromptHelp } from './prompt-help';
import { useWallet } from './wallet-provider';
import { isInAppBrowser } from '@/lib/in-app';
import { t } from '@/lib/language';

const never = () => () => undefined;

export function PasskeyForm() {
  const { user, create, signIn } = useWallet();
  const { pending, error, run } = useAction();
  const [name, setName] = useState('');
  // The server does not know the browser, so the first render says no.
  const inApp = useSyncExternalStore(
    never,
    () => isInAppBrowser(navigator.userAgent),
    () => false,
  );
  const busy = pending !== null || user !== null;

  return (
    <form
      className="max-w-md"
      onSubmit={(event) => {
        event.preventDefault();
        void run('create', () => create(name.trim()));
      }}
    >
      {inApp && <OpenElsewhere />}
      <Field
        label={t('Your name', 'Adın')}
        required
        pattern=".*\S.*"
        maxLength={40}
        autoComplete="nickname"
        value={name}
        onChange={(event) => {
          event.target.setCustomValidity('');
          setName(event.target.value);
        }}
        // The browser would say it in its own language, not in the page's.
        onInvalid={(event) =>
          event.currentTarget.setCustomValidity(t('Write a name for your new wallet.', 'Yeni cüzdanın için bir ad yaz.'))
        }
      />
      <Button type="submit" disabled={busy} className="mt-4 w-full">
        {pending === 'create'
          ? t('Creating your wallet', 'Cüzdanın oluşturuluyor')
          : t('Create wallet with a Passkey', 'Passkey ile cüzdan oluştur')}
      </Button>
      <p className="mt-6 text-muted">
        {t('Already have a wallet? You need no name.', 'Zaten cüzdanın var mı? Ad yazman gerekmez.')}
      </p>
      <Button
        type="button"
        variant="secondary"
        disabled={busy}
        className="mt-2 w-full"
        onClick={() => void run('signIn', () => signIn(name.trim()))}
      >
        {pending === 'signIn' ? t('Signing in', 'Giriş yapılıyor') : t('Sign in with a Passkey', 'Passkey ile giriş yap')}
      </Button>
      {pending === 'create' && (
        <p role="status" className="mt-3 font-medium">
          {t('Confirm with your device, wait about ten seconds, and confirm once more.', 'Cihazında onayla, yaklaşık on saniye bekle ve bir kez daha onayla.')}
        </p>
      )}
      {pending && <PromptHelp />}
      <ErrorMessage>{error}</ErrorMessage>
      {error && (
        <p className="mt-2">
          {t('Still stuck?', 'Hâlâ olmuyor mu?')}{' '}
          <Link href="/feedback" className="font-semibold underline underline-offset-4">
            {t('Tell us what happened', 'Ne olduğunu yaz')}
          </Link>
        </p>
      )}
      <p className="mt-4 text-muted">
        {t('StakeHabit runs on Stellar Testnet, so stakes have no real value. If you lose every Passkey of a wallet, you lose the wallet, so add a backup after you create it. By continuing, you accept these terms:', 'StakeHabit Stellar Testnet üzerinde çalışır, yatırılanların gerçek değeri yoktur. Bir cüzdanın bütün Passkey anahtarlarını kaybedersen cüzdanı da kaybedersin, bu yüzden oluşturduktan sonra bir yedek ekle. Devam ederek şunları kabul edersin:')}{' '}
        <LegalLinks />.
      </p>
    </form>
  );
}
