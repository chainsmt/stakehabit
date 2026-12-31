'use client';

import { useState } from 'react';
import type { Challenge } from '@/lib/api';
import { describeGoal, formatStake } from '@/lib/describe';
import { getInviteLink } from '@/lib/invite';
import { t } from '@/lib/language';
import { getWhatsAppLink, share } from '@/lib/share';
import { useAction } from '@/lib/use-action';
import { Button, buttonClass } from './button';
import { ErrorMessage } from './field';
import { CheckIcon, CopyIcon } from './icons';
import { Panel } from './ui';

/** The step between staking and playing: getting the link to one friend. */
export function InvitePanel({ challenge }: { challenge: Challenge }) {
  const [copied, setCopied] = useState(false);
  const { error, run } = useAction();
  const link = getInviteLink(challenge.id);
  const title = t('Invite one friend', 'Bir arkadaşını davet et');
  if (!link) {
    return (
      <Panel title={title}>
        <p className="mt-1">
          {t('The invitation link is only on the device where you created this challenge.', 'Davet linki yalnızca bu düelloyu oluşturduğun cihazda bulunur.')}
        </p>
      </Panel>
    );
  }
  const goal = describeGoal(challenge);
  const stake = formatStake(challenge);
  const message = t(
    `I challenge you: ${challenge.title}, ${goal}. We each stake ${stake}. Are you in?`,
    `Sana meydan okuyorum: ${challenge.title}. ${goal}. İkimiz de ${stake} yatırıyoruz. Var mısın?`,
  );
  return (
    <Panel title={title}>
      <p className="mt-1 text-muted">
        {t('Your stake is in. The challenge starts at midnight after your friend joins with the same stake.', 'Yatırdığın miktar hazır. Arkadaşın aynı miktarla katıldıktan sonraki gece yarısı düello başlar.')}
      </p>
      <p
        data-testid="invite-link"
        className="mt-4 rounded-xl border border-line bg-paper p-3 text-sm break-all"
      >
        {link}
      </p>
      <div className="mt-4 flex flex-wrap gap-3 max-sm:flex-col">
        {'share' in navigator && (
          <Button onClick={() => void run('share', () => share(message, link))}>
            {t('Send invitation', 'Daveti gönder')}
          </Button>
        )}
        <a
          href={getWhatsAppLink(message, link)}
          target="_blank"
          rel="noreferrer"
          className={buttonClass('share' in navigator ? 'secondary' : 'primary')}
        >
          {t('Send on WhatsApp', "WhatsApp'tan gönder")}
        </a>
        <Button
          variant="secondary"
          className="gap-2"
          onClick={() =>
            void run('copy', async () => {
              await navigator.clipboard.writeText(link);
              setCopied(true);
            })
          }
        >
          {copied ? <CheckIcon className="size-5" /> : <CopyIcon className="size-5" />}
          {copied ? t('Link copied', 'Link kopyalandı') : t('Copy link', 'Linki kopyala')}
        </Button>
      </div>
      <ErrorMessage>{error}</ErrorMessage>
      <h3 className="mt-6 font-bold">{t('What keeps you both to it', 'İkinizi buna ne bağlar?')}</h3>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5">
        <li>
          {t('Both stakes are locked in a contract on Stellar. It can only pay the two of you.', "İki tarafın yatırdığı da Stellar'daki bir sözleşmede kilitlenir. Sözleşme yalnızca ikinize ödeme yapabilir.")}
        </li>
        <li>
          {t('Every day you each enter your number and sign it. A day without a signature counts as missed.', 'Her gün ikiniz de sayınızı girip imzalarsınız. İmzalanmayan gün kaçırılmış sayılır.')}
        </li>
        <li>
          {t('After the last day, the contract pays whoever had more successful days. A tie returns both stakes.', 'Son günden sonra sözleşme, hedefi daha çok gün tutturana ödeme yapar. Beraberlikte herkes yatırdığını geri alır.')}
        </li>
      </ol>
      <p className="mt-3 text-muted">
        {t('Nobody checks the numbers themselves, so invite someone you trust.', 'Sayıların doğruluğunu kimse denetlemez, bu yüzden güvendiğin birini davet et.')}
      </p>
    </Panel>
  );
}
