'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { getBalances } from '@/lib/balances';
import { TOKENS } from '@/lib/config';
import { createChallenge } from '@/lib/contract';
import {
  createInviteSecret,
  getInviteSecret,
  saveInviteSecret,
} from '@/lib/invite';
import { getKit, requireSuccess } from '@/lib/kit';
import { useAction } from '@/lib/use-action';
import { Button } from './button';
import { ErrorMessage } from './field';
import { Panel } from './ui';
import { t } from '@/lib/language';

/** Offers a whole challenge in about four minutes, without a friend. */
export function PracticeRound({ address }: { address: string }) {
  const router = useRouter();
  // Shown at once, because it is only missing on servers without a contract.
  const [available, setAvailable] = useState(true);
  const { pending, error, run } = useAction();
  useEffect(
    () =>
      void run('load', async () =>
        setAvailable((await api.practice()).available),
      ),
    [run],
  );

  async function start() {
    const invite = await createInviteSecret();
    const { draft, input } = await api.startPractice(invite.hash);
    saveInviteSecret(draft.id, invite.secret);
    if ((await getBalances(address)).XLM < BigInt(input.stakeAmount)) {
      requireSuccess(await getKit().fundWallet(TOKENS.XLM.contract));
    }
    await createChallenge(address, input, draft);
    router.push(`/challenges/${draft.id}`);
  }

  if (!available) return null;
  return (
    <Panel title={t('Try it alone first', 'Önce tek başına dene')}>
      <p className="mt-1">
        {t('Play two one-minute days against a practice opponent. You stake 5 test XLM, check in twice, and see the payout in about four minutes.', 'Otomatik rakibe karşı birer dakikalık iki gün oyna. 5 test XLM yatırır, iki kez sonuç girer ve yaklaşık dört dakikada ödemeyi görürsün.')}
      </p>
      <Button
        variant="secondary"
        className="mt-4 w-full"
        disabled={pending !== null}
        onClick={() => void run('start', start)}
      >
        {pending === 'start' ? t('Staking 5 XLM', '5 XLM yatırılıyor') : t('Play a practice round', 'Deneme turu oyna')}
      </Button>
      <ErrorMessage>{error}</ErrorMessage>
    </Panel>
  );
}

/** Brings the opponent in as soon as the person's stake is on Stellar. */
export function CallOpponent({
  challengeId,
  onJoined,
}: {
  challengeId: string;
  onJoined: () => Promise<void>;
}) {
  const { pending, error, run } = useAction();
  const call = useCallback(
    () =>
      run('call', async () => {
        const secret = getInviteSecret(challengeId);
        if (!secret) {
          throw new Error(t('Open this round on the device where you started it.', 'Bu turu başlattığın cihazda aç.'));
        }
        await api.callOpponent(challengeId, secret);
        await onJoined();
      }),
    [challengeId, onJoined, run],
  );
  useEffect(() => void call(), [call]);

  if (!error) return null;
  return (
    <>
      <ErrorMessage>{error}</ErrorMessage>
      <Button
        className="mt-3 w-full"
        disabled={pending !== null}
        onClick={() => void call()}
      >
        {t('Call the opponent again', 'Rakibi tekrar çağır')}
      </Button>
    </>
  );
}
