'use client';

import { useState } from 'react';
import { t } from '@/lib/language';
import { useAction } from '@/lib/use-action';
import { Button } from './button';
import { ErrorMessage } from './field';
import { CheckIcon, CopyIcon } from './icons';

/** Helps people out of the browser inside another app. */
export function OpenElsewhere() {
  const [copied, setCopied] = useState(false);
  const { error, run } = useAction();
  return (
    <div className="mb-6 rounded-2xl bg-surface p-5">
      <p className="font-semibold">
        {t('Open this page in Chrome or Safari', "Bu sayfayı Chrome ya da Safari'de aç")}
      </p>
      <p className="mt-1">
        {t('You are in the browser of another app, where Passkeys can fail.', 'Şu an başka bir uygulamanın içindeki tarayıcıdasın, Passkey burada çalışmayabilir.')}
      </p>
      <Button
        type="button"
        variant="secondary"
        className="mt-3 w-full gap-2"
        onClick={() =>
          void run('copy', async () => {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
          })
        }
      >
        {copied ? <CheckIcon className="size-5" /> : <CopyIcon className="size-5" />}
        {copied ? t('Link copied', 'Link kopyalandı') : t('Copy link', 'Linki kopyala')}
      </Button>
      <ErrorMessage>{error}</ErrorMessage>
    </div>
  );
}
