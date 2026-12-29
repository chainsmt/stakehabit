'use client';

import { useState } from 'react';
import { api, type Challenge, type Day } from '@/lib/api';
import { formatNumber, formatTime } from '@/lib/describe';
import { useAction } from '@/lib/use-action';
import { Button } from './button';
import { ErrorMessage, Field } from './field';
import { t } from '@/lib/language';

/** Mount with a key per day, so a new day starts with an empty form. */
export function CheckinForm({
  challenge,
  day,
  saved,
  onSaved,
}: {
  challenge: Challenge;
  day: { index: number; closesAt: number };
  saved: Day | undefined;
  onSaved: () => Promise<void>;
}) {
  const [value, setValue] = useState(saved?.value?.toString() ?? '');
  const [note, setNote] = useState(saved?.note ?? '');
  const { pending, error, run } = useAction();
  const { dailyTarget, targetUnit, durationDays } = challenge;
  const done = saved?.value ?? null;
  const closes = formatTime(new Date(day.closesAt).toISOString());

  return (
    <form
      aria-label={t('Check-in', 'Günün sonucu')}
      className="mt-6 rounded-2xl bg-surface p-5"
      onSubmit={(event) => {
        event.preventDefault();
        void run('check in', async () => {
          await api.checkIn(challenge.id, {
            value: Number(value),
            note: note.trim(),
          });
          await onSaved();
        });
      }}
    >
      <h2 className="text-xl font-bold">
        {t(
          `Day ${day.index + 1} of ${durationDays}`,
          `${day.index + 1}. gün, toplam ${durationDays}`,
        )}
      </h2>
      <p data-testid="progress" className="text-lg">
        {describeProgress(done, dailyTarget, targetUnit)}
      </p>
      <p className="mb-4 text-muted">
        {t(
          `Self-reported, not verified. You can change it until ${closes}.`,
          `Kendi beyanın, doğrulanmaz. Değiştirebileceğin son an: ${closes}.`,
        )}
      </p>
      <Field
        label={t(`Your ${targetUnit} today`, `Bugün kaç ${targetUnit}?`)}
        type="number"
        required
        min={0}
        max={1_000_000_000}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <div className="mt-4">
        <Field
          label={t('Note', 'Not')}
          maxLength={200}
          hint={t('Optional. Your friend can see it.', 'İsteğe bağlı. Arkadaşın görebilir.')}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </div>
      <Button type="submit" className="mt-4 w-full" disabled={pending !== null}>
        {pending ? t('Saving', 'Kaydediliyor') : done === null ? t('Check in', 'Sonucu gir') : t('Update check-in', 'Sonucu güncelle')}
      </Button>
      <ErrorMessage>{error}</ErrorMessage>
    </form>
  );
}

function describeProgress(done: number | null, target: number, unit: string) {
  const [goal, now, left] = [target, done ?? 0, target - (done ?? 0)].map(
    formatNumber,
  );
  if (done === null) {
    return t(`Your target is ${goal} ${unit}.`, `Hedefin ${goal} ${unit}.`);
  }
  if (done >= target) {
    return t(`Target met: ${now} ${unit}.`, `Hedef tuttu: ${now} ${unit}.`);
  }
  return t(
    `${now} of ${goal} ${unit}, ${left} to go.`,
    `${now} / ${goal} ${unit}, ${left} kaldı.`,
  );
}
