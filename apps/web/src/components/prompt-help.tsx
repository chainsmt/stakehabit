'use client';

import { useSyncExternalStore } from 'react';
import { t } from '@/lib/language';
import { cancelPrompt, isPromptOpen, onPromptChange } from '@/lib/passkey-prompt';
import { Button } from './button';

/** A way out while the device should be asking for a Passkey. */
export function PromptHelp() {
  const open = useSyncExternalStore(onPromptChange, isPromptOpen, () => false);
  if (!open) return null;
  return (
    <div className="mt-3">
      <p className="text-muted">
        {t('Nothing on your screen? Cancel and try again, or open this page in Chrome or Safari.', "Ekranda bir şey çıkmadı mı? Vazgeçip tekrar dene ya da bu sayfayı Chrome veya Safari'de aç.")}
      </p>
      <Button type="button" variant="secondary" className="mt-3 w-full" onClick={cancelPrompt}>
        {t('Cancel', 'Vazgeç')}
      </Button>
    </div>
  );
}
