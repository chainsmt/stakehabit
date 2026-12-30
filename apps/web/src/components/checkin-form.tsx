'use client';

import { useEffect, useId, useState } from 'react';
import { api, type Challenge, type Day } from '@/lib/api';
import { prepareSigning, signDay } from '@/lib/contract';
import { formatNumber, formatTime } from '@/lib/describe';
import { t } from '@/lib/language';
import { useAction } from '@/lib/use-action';
import { Button } from './button';
import { ErrorMessage, Field } from './field';
import { CheckIcon, MinusIcon, PlusIcon } from './icons';

const MAX = 1_000_000_000;

/** Mount with a key per day, so a new day starts with an empty form. */
export function CheckinForm({
  challenge,
  address,
  day,
  saved,
  onSaved,
  compact = false,
}: {
  challenge: Challenge;
  /** Wallet that signs the check-in. */
  address: string;
  day: { index: number; closesAt: number };
  saved: Day | undefined;
  onSaved: () => Promise<void>;
  /** Only the number, for lists. A saved note stays as it is. */
  compact?: boolean;
}) {
  const [value, setValue] = useState(
    // In a practice round the number is made up, so nobody has to type one.
    String(saved?.value ?? (challenge.practice ? challenge.dailyTarget : '')),
  );
  const [note, setNote] = useState(saved?.note ?? '');
  const { pending, error, run } = useAction();
  const { dailyTarget, targetUnit, durationDays } = challenge;
  const { referee } = challenge;
  useEffect(() => prepareSigning(referee), [referee]);
  const done = saved?.value ?? null;
  const closes = formatTime(new Date(day.closesAt).toISOString());

  return (
    <form
      aria-label={
        compact
          ? t(`Check-in: ${challenge.title}`, `Günün sonucu: ${challenge.title}`)
          : t('Check-in', 'Günün sonucu')
      }
      className={compact ? '' : 'rounded-2xl bg-surface p-5 sm:p-6'}
      onSubmit={(event) => {
        event.preventDefault();
        void run('check in', async () => {
          const number = Number(value);
          const result = await signDay(address, challenge, { day: day.index, value: number });
          await api.checkIn(challenge.id, {
            value: number,
            note: note.trim(),
            signed: result?.signed,
          });
          await onSaved();
        });
      }}
    >
      {!compact && (
        <h2 className="text-lg font-bold">
          {t(
            `Day ${day.index + 1} of ${durationDays}`,
            `${day.index + 1}. gün, toplam ${durationDays}`,
          )}
        </h2>
      )}
      <Progress done={done} target={dailyTarget} unit={targetUnit} />
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <Stepper
          label={t(`Your ${targetUnit} today`, `Bugün kaç ${targetUnit}?`)}
          step={getStep(dailyTarget)}
          value={value}
          onChange={setValue}
        />
        {compact && <Submit pending={pending !== null} saved={done !== null} />}
      </div>
      {!compact && (
        <>
          {!challenge.practice && (
            <div className="mt-4">
              <Field
                label={t('Note', 'Not')}
                maxLength={200}
                hint={t('Optional. Your friend can see it.', 'İsteğe bağlı. Arkadaşın görebilir.')}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </div>
          )}
          <div className="mt-5">
            <Submit pending={pending !== null} saved={done !== null} />
          </div>
          <p className="mt-4 text-muted">
            {challenge.referee
              ? t(
                  `You sign it with your Passkey, and only your signature can give you the day. You can change it until ${closes}.`,
                  `Passkey'inle imzalarsın ve günü sana yalnızca kendi imzan yazdırabilir. Değiştirebileceğin son an: ${closes}.`,
                )
              : t(
                  `Self-reported, not verified. You can change it until ${closes}.`,
                  `Kendi beyanın, doğrulanmaz. Değiştirebileceğin son an: ${closes}.`,
                )}
          </p>
        </>
      )}
      {pending !== null && referee && (
        <p role="status" className="mt-3 font-medium">
          {t(
            'Confirm with your Passkey. Then Stellar needs about ten seconds.',
            "Passkey'inle onayla. Sonrası Stellar'da yaklaşık on saniye sürer.",
          )}
        </p>
      )}
      <ErrorMessage>{error}</ErrorMessage>
    </form>
  );
}

function Submit({ pending, saved }: { pending: boolean; saved: boolean }) {
  return (
    <Button
      type="submit"
      variant={saved ? 'secondary' : 'primary'}
      className="max-sm:w-full"
      disabled={pending}
    >
      {pending
        ? t('Signing', 'İmzalanıyor')
        : saved
          ? t('Update check-in', 'Sonucu güncelle')
          : t('Check in', 'Sonucu gir')}
    </Button>
  );
}

/** About ten steps lead to any target: 2 for 20 pages, 500 for 5,000 steps. */
function getStep(target: number): number {
  if (target < 15) return 1;
  const size = 10 ** Math.floor(Math.log10(target / 10));
  return Math.max(1, Math.round(target / 10 / size) * size);
}

function Stepper({
  label,
  step,
  value,
  onChange,
}: {
  label: string;
  step: number;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const move = (by: number) =>
    onChange(String(Math.min(MAX, Math.max(0, (Number(value) || 0) + by))));
  const buttonStyle =
    'grid h-11.5 w-12 shrink-0 place-items-center text-muted transition-colors hover:bg-surface hover:text-ink';
  return (
    <div className="min-w-0 grow sm:max-w-64">
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      <div className="mt-1.5 flex rounded-xl border border-muted bg-paper focus-within:outline-3 focus-within:outline-offset-3 focus-within:outline-you">
        <button
          type="button"
          aria-label={t(`${step} less`, `${step} azalt`)}
          className={`rounded-l-xl ${buttonStyle}`}
          onClick={() => move(-step)}
        >
          <MinusIcon />
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          required
          min={0}
          max={MAX}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full min-w-0 [appearance:textfield] bg-transparent text-center text-xl font-bold tabular-nums outline-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button
          type="button"
          aria-label={t(`${step} more`, `${step} artır`)}
          className={`rounded-r-xl ${buttonStyle}`}
          onClick={() => move(step)}
        >
          <PlusIcon />
        </button>
      </div>
    </div>
  );
}

function Progress({ done, target, unit }: { done: number | null; target: number; unit: string }) {
  const met = done !== null && done >= target;
  return (
    <>
      <p data-testid="progress" aria-live="polite" className="flex items-center gap-1.5 font-medium">
        {met && <CheckIcon className="size-5 text-you" />}
        {describeProgress(done, target, unit)}
      </p>
      <div aria-hidden className="mt-2 h-2.5 overflow-hidden rounded-full bg-line">
        <div
          className="h-full origin-left rounded-full bg-you transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${Math.min(1, (done ?? 0) / target)})` }}
        />
      </div>
    </>
  );
}

function describeProgress(done: number | null, target: number, unit: string) {
  const [goal, now, left] = [target, done ?? 0, target - (done ?? 0)].map(formatNumber);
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
