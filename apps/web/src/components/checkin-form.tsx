'use client';

import { useState } from 'react';
import { api, type Challenge, type Day } from '@/lib/api';
import { formatTime } from '@/lib/describe';
import { useAction } from '@/lib/use-action';
import { Button } from './button';
import { ErrorMessage, Field } from './field';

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

  return (
    <form
      aria-label="Check-in"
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
        Day {day.index + 1} of {durationDays}
      </h2>
      <p data-testid="progress" className="text-lg">
        {describeProgress(done, dailyTarget, targetUnit)}
      </p>
      <p className="mb-4 text-muted">
        Self-reported, not verified. You can change it until {formatTime(new Date(day.closesAt).toISOString())}.
      </p>
      <Field
        label={`Your ${targetUnit} today`}
        type="number"
        required
        min={0}
        max={1_000_000_000}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <div className="mt-4">
        <Field
          label="Note"
          maxLength={200}
          hint="Optional. Your friend can see it."
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </div>
      <Button type="submit" className="mt-4 w-full" disabled={pending !== null}>
        {pending ? 'Saving' : done === null ? 'Check in' : 'Update check-in'}
      </Button>
      <ErrorMessage>{error}</ErrorMessage>
    </form>
  );
}

function describeProgress(done: number | null, target: number, unit: string) {
  const goal = target.toLocaleString('en-US');
  if (done === null) return `Your target is ${goal} ${unit}.`;
  if (done >= target) return `Target met: ${done.toLocaleString('en-US')} ${unit}.`;
  return `${done.toLocaleString('en-US')} of ${goal} ${unit}, ${(target - done).toLocaleString('en-US')} to go.`;
}
