'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { use, useEffect, useState } from 'react';
import { Button, buttonClass } from '@/components/button';
import { ErrorMessage } from '@/components/field';
import { LanguageSwitch } from '@/components/language';
import { PasskeyForm } from '@/components/passkey-form';
import { Logo } from '@/components/site';
import { useWallet } from '@/components/wallet-provider';
import { api, type Invite } from '@/lib/api';
import { joinChallenge } from '@/lib/contract';
import { describeGoal, formatStake, formatTime } from '@/lib/describe';
import { parseInviteSecret } from '@/lib/invite';
import { useAction } from '@/lib/use-action';
import { t } from '@/lib/language';

export default function JoinPage({ params }: PageProps<'/join/[id]'>) {
  const { id } = use(params);
  const { user } = useWallet();
  const router = useRouter();
  const [invite, setInvite] = useState<Invite>();
  const { pending, error, run } = useAction();

  useEffect(
    () => void run('load', async () => setInvite(await api.invite(id))),
    [id, run],
  );

  async function join(terms: Invite, address: string) {
    const secret = parseInviteSecret(window.location.hash);
    if (!secret) {
      throw new Error(t('This link is incomplete. Ask your friend for the full link.', 'Bu link eksik. Arkadaşından tam linki iste.'));
    }
    await joinChallenge(address, terms, secret);
    router.push(`/challenges/${id}`);
  }

  return (
    <main className="mx-auto max-w-xl px-5 py-8">
      <div className="flex items-center justify-between">
        <Logo href={t('/', '/tr')} />
        <LanguageSwitch />
      </div>
      {invite && (
        <>
          <h1 className="mt-6 text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl break-words">
            {t(`${invite.creator.name} challenged you`, `${invite.creator.name} sana meydan okudu`)}
          </h1>
          <p className="mt-4 text-2xl font-bold break-words">{invite.title}</p>
          <p className="text-lg">{describeGoal(invite)}</p>
          {invite.description && <p className="mt-2">{invite.description}</p>}
          <p className="mt-4 text-lg">
            {t('You each stake', 'Her birinizin yatıracağı:')}{' '}
            <strong className="rounded-lg bg-you-soft text-ink px-3 py-0.5 whitespace-nowrap">
              {formatStake(invite)}
            </strong>
          </p>
          {invite.status === 'open' ? (
            <>
              <p className="mt-6 mb-6 rounded-2xl bg-surface p-4">
                {t(
                  "Check-ins are self-reported and neither of you can reject them. StakeHabit's server records each day's result on Stellar. Your stake is locked until the challenge ends, and you cannot leave early.",
                  "Sonuçları herkes kendisi girer ve hiçbiriniz diğerininkini reddedemez. Her günün sonucunu StakeHabit sunucusu Stellar'a kaydeder. Yatırdığın miktar düello bitene kadar kilitlenir, erken ayrılamazsın.",
                )}{' '}
                {t(
                  `Join before ${formatTime(invite.joinDeadline!)}.`,
                  `Son katılım: ${formatTime(invite.joinDeadline!)}.`,
                )}
              </p>
              {user ? (
                <>
                  <Button
                    className="w-full"
                    disabled={pending !== null}
                    onClick={() => void run('join', () => join(invite, user.address))}
                  >
                    {pending === 'join' ? t('Joining', 'Katılınıyor') : t(`Join and stake ${formatStake(invite)}`, `Katıl ve ${formatStake(invite)} yatır`)}
                  </Button>
                  <Link href="/wallet" className={`mt-3 w-full ${buttonClass('secondary')}`}>
                    {t('Open wallet', 'Cüzdanı aç')}
                  </Link>
                </>
              ) : (
                <PasskeyForm />
              )}
            </>
          ) : (
            <p className="mt-6 text-lg font-semibold">
              {t('This invitation is no longer open.', 'Bu davet artık açık değil.')}
            </p>
          )}
        </>
      )}
      <ErrorMessage>{error}</ErrorMessage>
    </main>
  );
}
