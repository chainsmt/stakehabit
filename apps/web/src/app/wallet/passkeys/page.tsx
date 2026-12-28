'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/button';
import { ErrorMessage, Field } from '@/components/field';
import { SignedIn } from '@/components/signed-in';
import { api, type Passkey } from '@/lib/api';
import { addBackupPasskey, isCurrent, removePasskey } from '@/lib/passkeys';
import { useAction } from '@/lib/use-action';

export default function PasskeysPage() {
  return <SignedIn>{() => <Passkeys />}</SignedIn>;
}

function Passkeys() {
  const [passkeys, setPasskeys] = useState<Passkey[]>();
  const [name, setName] = useState('');
  const { pending, error, run } = useAction();
  const load = useCallback(async () => setPasskeys(await api.passkeys()), []);
  useEffect(() => void run('load', load), [load, run]);

  return (
    <>
      <h1 className="text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">Passkeys</h1>
      <p className="mt-3 text-lg">
        Each Passkey here has full control of your wallet.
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

      <h2 className="mt-10 text-xl font-bold">Add a backup</h2>
      <p className="mt-1">
        When your browser asks where to save it, pick another phone or a
        security key. A backup next to the first Passkey is lost with it. Then
        approve the backup with the Passkey you use now.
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
          label="Name of the backup"
          required
          pattern=".*\S.*"
          maxLength={40}
          placeholder="Old phone"
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit" className="mt-4 w-full" disabled={pending !== null}>
          {pending === 'add' ? 'Adding backup' : 'Add backup Passkey'}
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
  const name = passkey.name ?? 'First Passkey';
  return (
    <li className="py-4">
      <span className="flex min-h-11 items-center justify-between gap-4">
        <span className="min-w-0 truncate text-lg font-semibold">{name}</span>
        {isCurrent(passkey) ? (
          <span className="text-muted">You use this one</span>
        ) : (
          !confirming && (
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setConfirming(true)}
            >
              Remove
            </Button>
          )
        )}
      </span>
      {confirming && (
        <div className="mt-2">
          <p>
            {name} will no longer open this wallet, and all other devices are
            signed out.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <Button disabled={busy} onClick={onRemove}>
              {busy ? 'Removing' : `Remove ${name}`}
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() => setConfirming(false)}
            >
              Keep it
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
