'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { t } from '@/lib/language';
import { useAction } from '@/lib/use-action';
import { Button } from './button';
import { ErrorMessage, Field, TextArea } from './field';
import { useWallet } from './wallet-provider';

/** Works without a wallet too, for people who could not open one. */
export function FeedbackForm() {
  const { user } = useWallet();
  const [message, setMessage] = useState('');
  const [mayQuote, setMayQuote] = useState(false);
  const [name, setName] = useState<string>();
  const [sent, setSent] = useState(false);
  const { pending, error, run } = useAction();
  const quoteName = name ?? user?.name ?? '';

  if (sent) {
    return (
      <div>
        <p role="status">
          {t('Thank you, we got it and we read every message.', 'Teşekkürler, bize ulaştı. Her mesajı okuyoruz.')}
        </p>
        <Button
          variant="secondary"
          className="mt-4"
          onClick={() => {
            setMessage('');
            setSent(false);
          }}
        >
          {t('Write something else', 'Bir şey daha yaz')}
        </Button>
      </div>
    );
  }
  return (
    <form
      aria-label={t('Feedback', 'Geri bildirim')}
      onSubmit={(event) => {
        event.preventDefault();
        void run('send', async () => {
          await api.sendFeedback({ message, mayQuote, name: mayQuote ? quoteName : '' });
          setSent(true);
        });
      }}
    >
      <TextArea
        label={t('What was unclear, what broke, what would you change?', 'Ne anlaşılmadı, ne bozuldu, neyi değiştirirdin?')}
        required
        rows={4}
        maxLength={2000}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
      />
      <label className="mt-3 flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          className="size-5 shrink-0"
          checked={mayQuote}
          onChange={(event) => setMayQuote(event.target.checked)}
        />
        {t('You may publish this with my first name', 'Bunu ilk adımla yayımlayabilirsiniz')}
      </label>
      {mayQuote && (
        <div className="mt-2">
          <Field
            label={t('First name', 'İlk adın')}
            required
            pattern=".*\S.*"
            maxLength={40}
            autoComplete="given-name"
            value={quoteName}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
      )}
      <Button
        type="submit"
        className="mt-4 max-sm:w-full"
        disabled={pending !== null || !message.trim()}
      >
        {pending ? t('Sending', 'Gönderiliyor') : t('Send feedback', 'Fikrimi gönder')}
      </Button>
      <ErrorMessage>{error}</ErrorMessage>
    </form>
  );
}
