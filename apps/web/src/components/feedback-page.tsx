'use client';

import { getLanguage, t } from '@/lib/language';
import { FeedbackForm } from './feedback-form';
import { LanguageSwitch } from './language';
import { SiteFooter, SiteHeader } from './site';
import { PageTitle } from './ui';

export function FeedbackPage() {
  const language = getLanguage();
  return (
    <div lang={language} className="flex min-h-dvh flex-col">
      <SiteHeader language={language} />
      <main className="mx-auto w-full max-w-xl flex-1 px-5 pt-6 pb-20">
        <PageTitle>{t('Tell us what you think', 'Fikrini yaz')}</PageTitle>
        <p className="mt-3 mb-8 text-lg text-muted">
          {t('One sentence is enough, and criticism helps the most. You do not need a wallet.', 'Tek cümle bile yeter, en çok da eleştiri işimize yarar. Cüzdan açman gerekmez.')}
        </p>
        <FeedbackForm />
        <div className="mt-6 -ml-2">
          <LanguageSwitch />
        </div>
      </main>
      <SiteFooter language={language} />
    </div>
  );
}
