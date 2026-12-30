'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { use, useEffect, useState } from 'react';
import { Button, buttonClass } from '@/components/button';
import { ErrorMessage } from '@/components/field';
import { Details } from '@/components/details';
import { Entry } from '@/components/entry';
import { PasskeyForm } from '@/components/passkey-form';
import { MissingBalance } from '@/components/top-up';
import { Loading, PageTitle } from '@/components/ui';
import { useWallet } from '@/components/wallet-provider';
import duel from '@/images/duel.webp';
import { api, type Invite } from '@/lib/api';
import { joinChallenge } from '@/lib/contract';
import { describeGoal, formatStake, formatTime } from '@/lib/describe';
import { getPicture } from '@/lib/habits';
import { parseInviteSecret } from '@/lib/invite';
import { useBalances } from '@/lib/store';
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

  if (!invite) {
    return (
      <Entry picture={duel}>
        {error ? <ErrorMessage>{error}</ErrorMessage> : <Loading />}
      </Entry>
    );
  }
  const stake = formatStake(invite);
  return (
    <Entry picture={getPicture(invite.category)}>
      <PageTitle>
        {t(`${invite.creator.name} challenged you`, `${invite.creator.name} sana meydan okudu`)}
      </PageTitle>
      <p className="mt-4 text-xl font-bold break-words">{invite.title}</p>
      {invite.description && <p className="mt-1 break-words">{invite.description}</p>}
      <Details
        rows={[
          [t('Goal', 'Hedef'), describeGoal(invite)],
          [t('You each stake', 'Kişi başı yatırılan'), stake],
          [t('The winner gets', 'Kazananın aldığı'), formatStake(invite, 2n)],
          ...(invite.status === 'open'
            ? [[t('Join before', 'Son katılım'), formatTime(invite.joinDeadline!)] as [string, string]]
            : []),
        ]}
      />
      {invite.status === 'open' ? (
        <>
          <p className="mt-4 mb-6 text-muted">
            {t(
              "Only join if you trust each other. A signature proves who entered a number, not that the habit happened, and neither of you can reject the other's days. You each sign your own days, and a contract on Stellar counts them. Your stake is locked until the challenge ends, and you cannot leave early.",
              "Yalnızca birbirinize güveniyorsanız katıl. İmza, sayıyı kimin girdiğini kanıtlar, alışkanlığın yapıldığını değil. Hiçbiriniz diğerinin gününü reddedemez. Herkes kendi gününü imzalar, Stellar'daki bir sözleşme sayar. Yatırdığın miktar düello bitene kadar kilitlenir, erken ayrılamazsın.",
            )}
          </p>
          {user ? (
            <Join
              invite={invite}
              address={user.address}
              pending={pending === 'join'}
              onJoin={() => void run('join', () => join(invite, user.address))}
            />
          ) : (
            <PasskeyForm />
          )}
        </>
      ) : (
        <>
          <p className="mt-6 mb-4 text-lg font-semibold">
            {t('This invitation is no longer open.', 'Bu davet artık açık değil.')}
          </p>
          <Link href={user ? '/challenges/new' : t('/', '/tr')} className={buttonClass()}>
            {user
              ? t('Create your own challenge', 'Kendi düellonu oluştur')
              : t('See what StakeHabit is', "StakeHabit'i tanı")}
          </Link>
        </>
      )}
      <ErrorMessage>{error}</ErrorMessage>
    </Entry>
  );
}

function Join({
  invite,
  address,
  pending,
  onJoin,
}: {
  invite: Invite;
  address: string;
  pending: boolean;
  onJoin: () => void;
}) {
  const { value: balances, refresh } = useBalances(address);
  const stake = BigInt(invite.stakeAmount);
  const enough = !balances || balances[invite.token] >= stake;
  return (
    <>
      <MissingBalance
        balances={balances}
        token={invite.token}
        stake={stake}
        onAdded={refresh}
      />
      {enough && (
        <Button className="w-full" disabled={pending} onClick={onJoin}>
          {pending
            ? t('Joining', 'Katılınıyor')
            : t(`Join and stake ${formatStake(invite)}`, `Katıl ve ${formatStake(invite)} yatır`)}
        </Button>
      )}
      <Link
        href="/wallet"
        className="mt-3 inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
      >
        {t('Open wallet', 'Cüzdanı aç')}
      </Link>
    </>
  );
}
