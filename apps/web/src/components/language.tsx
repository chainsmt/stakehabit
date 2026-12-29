'use client';

import {
  Fragment,
  useLayoutEffect,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import {
  getLanguage,
  restoreLanguage,
  setLanguage,
  subscribeLanguage,
} from '@/lib/language';
import { updatePushLanguage } from '@/lib/push';

/** Starts in English like the server, and changes before the first paint. */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const language = useSyncExternalStore(
    subscribeLanguage,
    getLanguage,
    () => 'en' as const,
  );
  useLayoutEffect(restoreLanguage, []);
  return <Fragment key={language}>{children}</Fragment>;
}

export function LanguageSwitch() {
  const other = getLanguage() === 'tr' ? 'en' : 'tr';
  return (
    <button
      type="button"
      lang={other}
      className="min-h-11 px-2 font-medium text-muted hover:text-ink"
      onClick={() => {
        setLanguage(other);
        updatePushLanguage().catch((error) =>
          console.error('Could not change the language of reminders', error),
        );
      }}
    >
      {other === 'tr' ? 'Türkçe' : 'English'}
    </button>
  );
}
