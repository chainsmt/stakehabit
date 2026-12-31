'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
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
import { PromptHelp } from './prompt-help';
import { Panel } from './ui';
import { t } from '@/lib/language';

/** The stake that the server sets for a practice round, 5 XLM. */
const PRACTICE_STAKE = 50_000_000n;

/** Offers a whole challenge in about three minutes, without a friend. */
export function PracticeRound({ address }: { address: string }) {
  // Shown at once, because it is only missing on servers without a contract.
  const [available, setAvailable] = useState(true);
  useEffect(() => {
    api.practice().then(
      (practice) => setAvailable(practice.available),
      (error) => console.error('Could not ask for practice rounds', error),
    );
  }, []);

  if (!available) return null;
  return (
    <Panel title={t('Try it alone first', 'Önce tek başına dene')}>
      <p className="mt-1 mb-4">
        {t('Play one day that lasts a minute against a practice opponent. You stake 5 test XLM, enter one number, and see the payout. It takes about three minutes.', 'Otomatik rakibe karşı bir dakika süren tek bir gün oyna. 5 test XLM yatırır, tek bir sayı girer ve ödemeyi görürsün. Yaklaşık üç dakika sürer.')}
      </p>
      <StartPractice address={address} />
    </Panel>
  );
}

export function StartPractice({
  address,
  prepare = false,
}: {
  address: string;
  /** Adds test money before the button is pressed, to save the wait after it. */
  prepare?: boolean;
}) {
  const router = useRouter();
  const { pending, error, run } = useAction();
  const funding = useRef<Promise<void>>(undefined);
  const fund = useCallback(() => {
    funding.current ??= addTestMoney(address).catch((error) => {
      funding.current = undefined;
      throw error;
    });
    return funding.current;
  }, [address]);
  useEffect(() => {
    // The button tries again, and shows the error if there still is one.
    if (prepare) fund().catch((error) => console.error('Could not add test money', error));
  }, [prepare, fund]);

  async function start() {
    const invite = await createInviteSecret();
    const [{ draft, input }] = await Promise.all([api.startPractice(invite.hash), fund()]);
    saveInviteSecret(draft.id, invite.secret);
    await createChallenge(address, input, draft);
    router.push(`/challenges/${draft.id}`);
  }

  return (
    <>
      <Button
        className="w-full"
        disabled={pending !== null}
        onClick={() => void run('start', start)}
      >
        {pending ? t('Staking 5 XLM', '5 XLM yatırılıyor') : t('Play a practice round', 'Deneme turu oyna')}
      </Button>
      {pending && (
        <p role="status" className="mt-3 font-medium">
          {t('Confirm with your Passkey when your device asks. Then Stellar needs about ten seconds.', "Cihazın sorunca Passkey'inle onayla. Sonrası Stellar'da yaklaşık on saniye sürer.")}
        </p>
      )}
      {pending && <PromptHelp />}
      <ErrorMessage>{error}</ErrorMessage>
    </>
  );
}

/** Does nothing when the wallet can already pay the stake of a round. */
async function addTestMoney(address: string): Promise<void> {
  if ((await getBalances(address)).XLM < PRACTICE_STAKE) {
    requireSuccess(await getKit().fundWallet(TOKENS.XLM.contract));
  }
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
