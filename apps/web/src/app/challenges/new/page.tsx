'use client';

import { useRouter } from 'next/navigation';
import { use, useEffect, useState } from 'react';
import { Button } from '@/components/button';
import { ErrorMessage, Field, SelectField } from '@/components/field';
import { SignedIn } from '@/components/signed-in';
import { parseAmount, toDecimal } from '@/lib/amount';
import { api, type Challenge, type NewChallenge } from '@/lib/api';
import type { TokenCode } from '@/lib/config';
import { createChallenge } from '@/lib/contract';
import { createInviteSecret, saveInviteSecret } from '@/lib/invite';
import { useAction } from '@/lib/use-action';
import { t } from '@/lib/language';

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
    if (stake === null) throw new Error(t('Enter the stake as a number, like 10.', 'Yatırılacak miktarı sayı olarak yaz, örneğin 10.'));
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
      <h1 className="text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">{t('Create challenge', 'Düello oluştur')}</h1>
      <form
        className="mt-6 space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void run('create', () => create(form));
        }}
      >
        <Field label={t('Name', 'Ad')} name="title" required maxLength={80} placeholder={t('Morning run', 'Sabah koşusu')} defaultValue={previous?.title} />
        <Field label={t('Details', 'Ayrıntılar')} name="description" maxLength={500} hint={t('Optional. Say what counts and what does not.', 'İsteğe bağlı. Neyin sayılıp neyin sayılmadığını yaz.')} defaultValue={previous?.description} />
        <SelectField label={t('Category', 'Kategori')} name="category" defaultValue={previous?.category}>
          <option value="fitness">{t('Fitness', 'Spor')}</option>
          <option value="reading">{t('Reading', 'Okuma')}</option>
          <option value="study">{t('Study', 'Ders')}</option>
          <option value="health">{t('Health', 'Sağlık')}</option>
          <option value="other">{t('Other', 'Diğer')}</option>
        </SelectField>
        <div className="grid grid-cols-2 gap-4">
          <Field label={t('Daily target', 'Günlük hedef')} name="dailyTarget" type="number" required min={1} max={1_000_000} placeholder="20" defaultValue={previous?.dailyTarget} />
          <Field label={t('Unit', 'Birim')} name="targetUnit" required maxLength={20} placeholder={t('pages', 'sayfa')} defaultValue={previous?.targetUnit} />
        </div>
        <Field label={t('Number of days', 'Gün sayısı')} name="durationDays" type="number" required min={1} max={30} defaultValue={previous?.durationDays ?? 7} />
        <div className="grid grid-cols-2 gap-4">
          <Field label={t('Stake each', 'Kişi başı yatırılan')} name="stake" type="number" inputMode="decimal" required min={1} max={MAX_STAKE[token]} step="0.0000001" defaultValue={previous ? toDecimal(BigInt(previous.stakeAmount)) : 10} />
          <SelectField label={t('Currency', 'Para birimi')} value={token} onChange={(event) => setToken(event.target.value as TokenCode)}>
            <option>XLM</option>
            <option>USDC</option>
          </SelectField>
        </div>
        <p className="rounded-2xl bg-surface p-4">
          {t("Check-ins are self-reported and your friend cannot reject them. Only challenge someone you trust. StakeHabit's server records each day's result on Stellar. Your stake is locked until the challenge ends, or until you cancel before your friend joins.", "Sonuçları herkes kendisi girer ve arkadaşın seninkini reddedemez. Yalnızca güvendiğin birine meydan oku. Her günün sonucunu StakeHabit sunucusu Stellar'a kaydeder. Yatırdığın miktar düello bitene ya da sen arkadaşın katılmadan iptal edene kadar kilitlenir.")}
        </p>
        <Button type="submit" disabled={pending !== null} className="w-full">
          {pending ? t('Creating and staking', 'Oluşturuluyor ve yatırılıyor') : t('Create and stake', 'Oluştur ve yatır')}
        </Button>
        <ErrorMessage>{error}</ErrorMessage>
      </form>
    </>
  );
}
