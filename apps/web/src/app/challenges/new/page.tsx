'use client';

import { useRouter } from 'next/navigation';
import { use, useEffect, useState } from 'react';
import { Button } from '@/components/button';
import { ErrorMessage, Field, SelectField } from '@/components/field';
import { SignedIn } from '@/components/signed-in';
import { formatAmount, parseAmount } from '@/lib/amount';
import { api, type Challenge, type NewChallenge } from '@/lib/api';
import type { TokenCode } from '@/lib/config';
import { createChallenge } from '@/lib/contract';
import { createInviteSecret, saveInviteSecret } from '@/lib/invite';
import { useAction } from '@/lib/use-action';

const MAX_STAKE: Record<TokenCode, number> = { XLM: 100, USDC: 20 };

/** With `?from=ID`, the form starts with the terms of that challenge. */
export default function NewChallengePage({
  searchParams,
}: PageProps<'/challenges/new'>) {
  const { from } = use(searchParams);
  return (
    <SignedIn>
      {(user) =>
        typeof from === 'string' ? (
          <PlayAgain address={user.address} from={from} />
        ) : (
          <NewChallenge address={user.address} />
        )
      }
    </SignedIn>
  );
}

function PlayAgain({ address, from }: { address: string; from: string }) {
  const [previous, setPrevious] = useState<Challenge>();
  const { error, run } = useAction();
  useEffect(
    () => void run('load', async () => setPrevious(await api.challenge(from))),
    [from, run],
  );
  if (!previous) return <ErrorMessage>{error}</ErrorMessage>;
  return <NewChallenge address={address} previous={previous} />;
}

function NewChallenge({
  address,
  previous,
}: {
  address: string;
  previous?: Challenge;
}) {
  const router = useRouter();
  const { pending, error, run } = useAction();
  const [token, setToken] = useState<TokenCode>(previous?.token ?? 'XLM');

  async function create(form: FormData) {
    const text = (name: string) => String(form.get(name)).trim();
    const stake = parseAmount(text('stake'));
    if (stake === null) throw new Error('Enter the stake as a number, like 10.');
    const invite = await createInviteSecret();
    const input: NewChallenge = {
      title: text('title'),
      description: text('description'),
      category: text('category'),
      dailyTarget: Number(text('dailyTarget')),
      targetUnit: text('targetUnit'),
      durationDays: Number(text('durationDays')),
      token,
      stakeAmount: stake.toString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      utcOffsetSeconds: -new Date().getTimezoneOffset() * 60,
      inviteHash: invite.hash,
    };
    const draft = await api.createDraft(input);
    // Saved before the stake moves, so the link survives a closed tab.
    saveInviteSecret(draft.id, invite.secret);
    await createChallenge(address, input, draft);
    router.push(`/challenges/${draft.id}`);
  }

  return (
    <>
      <h1 className="text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">Create challenge</h1>
      <form
        className="mt-6 space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void run('create', () => create(form));
        }}
      >
        <Field label="Name" name="title" required maxLength={80} placeholder="Morning run" defaultValue={previous?.title} />
        <Field label="Details" name="description" maxLength={500} hint="Optional. Say what counts and what does not." defaultValue={previous?.description} />
        <SelectField label="Category" name="category" defaultValue={previous?.category}>
          <option value="fitness">Fitness</option>
          <option value="reading">Reading</option>
          <option value="study">Study</option>
          <option value="health">Health</option>
          <option value="other">Other</option>
        </SelectField>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Daily target" name="dailyTarget" type="number" required min={1} max={1_000_000} placeholder="20" defaultValue={previous?.dailyTarget} />
          <Field label="Unit" name="targetUnit" required maxLength={20} placeholder="pages" defaultValue={previous?.targetUnit} />
        </div>
        <Field label="Number of days" name="durationDays" type="number" required min={1} max={30} defaultValue={previous?.durationDays ?? 7} />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Stake each" name="stake" type="number" inputMode="decimal" required min={1} max={MAX_STAKE[token]} step="0.0000001" defaultValue={previous ? formatAmount(BigInt(previous.stakeAmount)).replaceAll(',', '') : 10} />
          <SelectField label="Currency" value={token} onChange={(event) => setToken(event.target.value as TokenCode)}>
            <option>XLM</option>
            <option>USDC</option>
          </SelectField>
        </div>
        <p className="rounded-2xl bg-surface p-4">
          Check-ins are self-reported and your friend cannot reject them. Only
          challenge someone you trust. StakeHabit&apos;s server records each
          day&apos;s result on Stellar. Your stake is locked until the challenge
          ends, or until you cancel before your friend joins.
        </p>
        <Button type="submit" disabled={pending !== null} className="w-full">
          {pending ? 'Creating and staking' : 'Create and stake'}
        </Button>
        <ErrorMessage>{error}</ErrorMessage>
      </form>
    </>
  );
}
