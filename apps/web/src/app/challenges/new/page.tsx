'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { use, useEffect, useState, type ReactNode } from 'react';
import { Button } from '@/components/button';
import { ErrorMessage, Field, SelectField } from '@/components/field';
import { SignedIn } from '@/components/signed-in';
import { MissingBalance } from '@/components/top-up';
import { Loading, PageTitle } from '@/components/ui';
import { formatAmount, parseAmount, toDecimal } from '@/lib/amount';
import { api, type Challenge, type NewChallenge } from '@/lib/api';
import type { TokenCode } from '@/lib/config';
import { createChallenge } from '@/lib/contract';
import { getHabits, getPicture } from '@/lib/habits';
import { createInviteSecret, saveInviteSecret } from '@/lib/invite';
import { t } from '@/lib/language';
import { useBalances } from '@/lib/store';
import { useAction } from '@/lib/use-action';

const MAX_STAKE: Record<TokenCode, number> = { XLM: 100, USDC: 20 };
const STAKES: Record<TokenCode, string[]> = {
  XLM: ['5', '10', '25', '50'],
  USDC: ['1', '5', '10', '20'],
};
const DURATIONS = ['3', '7', '14', '30'];

/**
 * With `?from=ID`, the form starts with the terms of that challenge, and with
 * `?habit=CATEGORY` with an example.
 */
export default function NewChallengePage({ searchParams }: PageProps<'/challenges/new'>) {
  const { from, habit } = use(searchParams);
  return (
    <SignedIn title={t('Create challenge', 'Düello oluştur')}>
      {(user) =>
        typeof from === 'string' ? (
          <PlayAgain address={user.address} from={from} />
        ) : (
          <NewChallengeForm address={user.address} start={startWith(habit)} />
        )
      }
    </SignedIn>
  );
}

/** What the form holds, as typed. */
type Draft = Pick<
  Challenge,
  'title' | 'description' | 'category' | 'targetUnit' | 'token'
> & { dailyTarget: string; durationDays: string; stake: string };

function startWith(category: unknown): Draft {
  const habits = getHabits();
  const { label: _, ...habit } = habits.find((h) => h.category === category) ?? habits[0]!;
  return { ...habit, description: '', durationDays: '7', stake: '10', token: 'XLM' };
}

function PlayAgain({ address, from }: { address: string; from: string }) {
  const [previous, setPrevious] = useState<Challenge>();
  const { error, run } = useAction();
  useEffect(
    () => void run('load', async () => setPrevious(await api.challenge(from))),
    [from, run],
  );
  if (!previous) return error ? <ErrorMessage>{error}</ErrorMessage> : <Loading />;
  const { title, description, category, targetUnit, token } = previous;
  return (
    <NewChallengeForm
      address={address}
      start={{
        title,
        description,
        category,
        targetUnit,
        token,
        dailyTarget: String(previous.dailyTarget),
        durationDays: String(previous.durationDays),
        stake: toDecimal(BigInt(previous.stakeAmount)),
      }}
    />
  );
}

function NewChallengeForm({ address, start }: { address: string; start: Draft }) {
  const router = useRouter();
  const { pending, error, run } = useAction();
  const { value: balances, refresh } = useBalances(address);
  const [draft, setDraft] = useState(start);
  const set = (changes: Partial<Draft>) => setDraft({ ...draft, ...changes });
  const stake = parseAmount(draft.stake) ?? 0n;

  const enough = !balances || balances[draft.token] >= stake;

  async function create() {
    if (!stake) {
      throw new Error(t('Enter the stake as a number, like 10.', 'Yatırılacak miktarı sayı olarak yaz, örneğin 10.'));
    }
    const invite = await createInviteSecret();
    const input: NewChallenge = {
      title: draft.title.trim(),
      description: draft.description.trim(),
      category: draft.category,
      dailyTarget: Number(draft.dailyTarget),
      targetUnit: draft.targetUnit.trim(),
      durationDays: Number(draft.durationDays),
      token: draft.token,
      stakeAmount: stake.toString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      utcOffsetSeconds: -new Date().getTimezoneOffset() * 60,
      inviteHash: invite.hash,
    };
    const created = await api.createDraft(input);
    // Saved before the stake moves, so the link survives a closed tab.
    saveInviteSecret(created.id, invite.secret);
    await createChallenge(address, input, created);
    router.push(`/challenges/${created.id}`);
  }

  return (
    <>
      <PageTitle>{t('Create challenge', 'Düello oluştur')}</PageTitle>
      <form
        className="mt-6 grid items-start gap-x-10 gap-y-8 lg:grid-cols-[1fr_22rem]"
        onSubmit={(event) => {
          event.preventDefault();
          void run('create', create);
        }}
      >
        <div className="min-w-0 space-y-8">
          <HabitPicker
            category={draft.category}
            onPick={({ label: _, ...habit }) => set(habit)}
          />
          <div className="space-y-5">
            <Field
              label={t('Name', 'Ad')}
              required
              pattern=".*\S.*"
              maxLength={80}
              placeholder={t('Morning run', 'Sabah koşusu')}
              value={draft.title}
              onChange={(event) => set({ title: event.target.value })}
            />
            <div className="grid grid-cols-2 gap-4">
              <Field
                label={t('Daily target', 'Günlük hedef')}
                type="number"
                inputMode="numeric"
                required
                min={1}
                max={1_000_000}
                value={draft.dailyTarget}
                onChange={(event) => set({ dailyTarget: event.target.value })}
              />
              <Field
                label={t('Unit', 'Birim')}
                required
                pattern=".*\S.*"
                maxLength={20}
                placeholder={t('kilometers', 'kilometre')}
                value={draft.targetUnit}
                onChange={(event) => set({ targetUnit: event.target.value })}
              />
            </div>
            <Field
              label={t('Details', 'Ayrıntılar')}
              maxLength={500}
              hint={t('Optional. Say what counts and what does not.', 'İsteğe bağlı. Neyin sayılıp neyin sayılmadığını yaz.')}
              value={draft.description}
              onChange={(event) => set({ description: event.target.value })}
            />
          </div>
          <div>
            <Field
              label={t('Number of days', 'Gün sayısı')}
              type="number"
              inputMode="numeric"
              required
              min={1}
              max={30}
              value={draft.durationDays}
              onChange={(event) => set({ durationDays: event.target.value })}
            />
            <Choices
              label={t('Common lengths', 'Sık seçilen süreler')}
              options={DURATIONS}
              describe={(days) => t(`${days} days`, `${days} gün`)}
              value={draft.durationDays}
              onChoose={(durationDays) => set({ durationDays })}
            />
          </div>
          <div>
            <div className="grid grid-cols-2 gap-4">
              <Field
                label={t('Stake each', 'Kişi başı yatırılan')}
                type="number"
                inputMode="decimal"
                required
                min={1}
                max={MAX_STAKE[draft.token]}
                step="0.0000001"
                value={draft.stake}
                onChange={(event) => set({ stake: event.target.value })}
              />
              <SelectField
                label={t('Currency', 'Para birimi')}
                value={draft.token}
                onChange={(event) => set({ token: event.target.value as TokenCode })}
              >
                <option>XLM</option>
                <option>USDC</option>
              </SelectField>
            </div>
            <Choices
              label={t('Common stakes', 'Sık seçilen miktarlar')}
              options={STAKES[draft.token]}
              describe={(amount) => `${amount} ${draft.token}`}
              value={draft.stake}
              onChoose={(amount) => set({ stake: amount })}
            />
          </div>
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-24">
          <Summary draft={draft} stake={stake} />
          <MissingBalance
            balances={balances}
            token={draft.token}
            stake={stake}
            onAdded={refresh}
          />
          {enough && (
            <Button type="submit" disabled={pending !== null} className="w-full">
              {pending
                ? t('Creating and staking', 'Oluşturuluyor ve yatırılıyor')
                : t('Create and stake', 'Oluştur ve yatır')}
            </Button>
          )}
          <ErrorMessage>{error}</ErrorMessage>
          <p className="text-sm text-muted">
            {t("Check-ins are self-reported and your friend cannot reject them. Only challenge someone you trust. You each sign your own days, and a contract on Stellar counts them. Your stake is locked until the challenge ends, or until you cancel before your friend joins.", "Sonuçları herkes kendisi girer ve arkadaşın seninkini reddedemez. Yalnızca güvendiğin birine meydan oku. Herkes kendi gününü imzalar, Stellar'daki bir sözleşme sayar. Yatırdığın miktar düello bitene ya da sen arkadaşın katılmadan iptal edene kadar kilitlenir.")}
          </p>
        </aside>
      </form>
    </>
  );
}

function HabitPicker({
  category,
  onPick,
}: {
  category: string;
  onPick: (habit: ReturnType<typeof getHabits>[number]) => void;
}) {
  return (
    <fieldset>
      <legend className="font-semibold">{t('Habit', 'Alışkanlık')}</legend>
      <div className="mt-2 grid grid-cols-3 gap-3 sm:grid-cols-5">
        {getHabits().map((habit) => (
          <label key={habit.category} className="group cursor-pointer">
            <input
              type="radio"
              name="habit"
              className="peer sr-only"
              checked={habit.category === category}
              onChange={() => onPick(habit)}
            />
            <Image
              src={getPicture(habit.category)}
              alt=""
              sizes="10rem"
              className="aspect-square w-full rounded-2xl outline-offset-3 outline-you peer-checked:outline-3 peer-focus-visible:outline-5"
            />
            <span className="mt-2 block text-sm leading-tight font-medium text-muted group-has-checked:font-bold group-has-checked:text-ink">
              {habit.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Shortcuts that fill in the field above them. */
function Choices({
  label,
  options,
  describe,
  value,
  onChoose,
}: {
  label: string;
  options: string[];
  describe: (option: string) => string;
  value: string;
  onChoose: (option: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="mt-3 grid grid-cols-4 gap-2 sm:flex">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChoose(option)}
          className="min-h-11 rounded-xl bg-surface font-medium whitespace-nowrap tabular-nums transition-colors hover:bg-line sm:px-4 aria-pressed:bg-ink aria-pressed:text-paper"
        >
          {describe(option)}
        </button>
      ))}
    </div>
  );
}

/** The bet in words, while the person fills in the form. */
function Summary({ draft, stake }: { draft: Draft; stake: bigint }) {
  const { token, category, dailyTarget, targetUnit, durationDays } = draft;
  const [one, both] = [stake, 2n * stake].map((units) => `${formatAmount(units)} ${token}`);
  const lines: [string, ReactNode][] = [
    [
      t('Every day', 'Her gün'),
      dailyTarget && targetUnit ? `${dailyTarget} ${targetUnit}` : '…',
    ],
    [t('For', 'Süre'), t(durationDays === '1' ? '1 day' : `${durationDays || '…'} days`, `${durationDays || '…'} gün`)],
    [t('You stake', 'Yatırdığın'), one],
    [t('Your friend stakes', 'Arkadaşının yatırdığı'), one],
  ];
  return (
    <section
      aria-label={t('Summary', 'Özet')}
      className="overflow-hidden rounded-2xl bg-surface"
    >
      <Image
        src={getPicture(category)}
        alt=""
        sizes="22rem"
        className="aspect-[2/1] w-full object-cover max-lg:hidden"
      />
      <div className="p-5">
        <dl>
          {lines.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-1">
              <dt className="text-muted">{label}</dt>
              <dd className="min-w-0 text-right font-semibold break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 border-t border-line pt-3 text-lg font-bold text-balance">
          {t(`More successful days wins ${both}.`, `Hedefi daha çok gün tutturan ${both} kazanır.`)}
        </p>
        <p className="mt-1 text-muted">
          {t('A tie returns both stakes. The first day starts at midnight after your friend joins.', 'Beraberlikte herkes parasını geri alır. İlk gün, arkadaşın katıldıktan sonraki gece yarısı başlar.')}
        </p>
      </div>
    </section>
  );
}
