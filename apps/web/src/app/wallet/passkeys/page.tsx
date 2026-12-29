'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/button';
import { ErrorMessage, Field } from '@/components/field';
import { SignedIn } from '@/components/signed-in';
import { PageTitle } from '@/components/ui';
import { api, type Passkey } from '@/lib/api';
import { addBackupPasskey, isCurrent, removePasskey } from '@/lib/passkeys';
import { useAction } from '@/lib/use-action';
import { t } from '@/lib/language';

export default function PasskeysPage() {
  return (
    <SignedIn title={t('Passkeys', 'Passkey anahtarları')}>
      {() => (
        <div className="mx-auto max-w-xl">
          <Passkeys />
        </div>
      )}
    </SignedIn>
  );
}

function Passkeys() {
  const [passkeys, setPasskeys] = useState<Passkey[]>();
  const [name, setName] = useState('');
  const { pending, error, run } = useAction();
  const load = useCallback(async () => setPasskeys(await api.passkeys()), []);
  useEffect(() => void run('load', load), [load, run]);

  return (
    <>
      <PageTitle>{t('Passkeys', 'Passkey anahtarları')}</PageTitle>
      <p className="mt-3 text-lg">
        {t('Each Passkey here has full control of your wallet.', 'Buradaki her Passkey cüzdanını tamamen kontrol eder.')}
      </p>
      <ul className="mt-6 divide-y divide-line border-y border-line">
        {passkeys?.map((passkey) => (
          <PasskeyItem
            key={passkey.credentialId}
            passkey={passkey}
            busy={pending !== null}
            onRemove={() =>
              void run('remove', async () => {
                await removePasskey(passkey);
                await load();
              })
            }
          />
        ))}
      </ul>

      <h2 className="mt-10 text-xl font-bold">{t('Add a backup', 'Yedek ekle')}</h2>
      <p className="mt-1">
        {t('When your browser asks where to save it, pick another phone or a security key. A backup next to the first Passkey is lost with it. Then approve the backup with the Passkey you use now.', 'Tarayıcı nereye kaydedileceğini sorduğunda başka bir telefon ya da güvenlik anahtarı seç. İlk Passkey ile aynı yerdeki yedek onunla birlikte kaybolur. Sonra yedeği şu an kullandığın Passkey ile onayla.')}
      </p>
      <form
        className="mt-4"
        onSubmit={(event) => {
          event.preventDefault();
          void run('add', async () => {
            await addBackupPasskey(name.trim());
            setName('');
            await load();
          });
        }}
      >
        <Field
          label={t('Name of the backup', 'Yedeğin adı')}
          required
          pattern=".*\S.*"
          maxLength={40}
          placeholder={t('Old phone', 'Eski telefon')}
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit" className="mt-4 w-full" disabled={pending !== null}>
          {pending === 'add' ? t('Adding backup', 'Yedek ekleniyor') : t('Add backup Passkey', 'Yedek Passkey ekle')}
        </Button>
      </form>
      <ErrorMessage>{error}</ErrorMessage>
    </>
  );
}

function PasskeyItem({
  passkey,
  busy,
  onRemove,
}: {
  passkey: Passkey;
  busy: boolean;
  onRemove: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const name = passkey.name ?? t('First Passkey', 'İlk Passkey');
  return (
    <li className="py-4">
      <span className="flex min-h-11 items-center justify-between gap-4">
        <span className="min-w-0 truncate text-lg font-semibold">{name}</span>
        {isCurrent(passkey) ? (
          <span className="text-muted">{t('You use this one', 'Bunu kullanıyorsun')}</span>
        ) : (
          !confirming && (
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setConfirming(true)}
            >
              {t('Remove', 'Kaldır')}
            </Button>
          )
        )}
      </span>
      {confirming && (
        <div className="mt-2">
          <p>
            {t(
              `${name} will no longer open this wallet, and all other devices are signed out.`,
              `${name} artık bu cüzdanı açamayacak ve diğer bütün cihazların oturumu kapanacak.`,
            )}
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button disabled={busy} onClick={onRemove}>
              {busy ? t('Removing', 'Kaldırılıyor') : t(`Remove ${name}`, `Kaldır: ${name}`)}
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setConfirming(false)}
            >
              {t('Keep it', 'Kalsın')}
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
