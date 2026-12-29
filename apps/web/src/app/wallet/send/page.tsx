'use client';

import { StrKey } from '@stellar/stellar-sdk';
import Link from 'next/link';
import { useState } from 'react';
import { Button, buttonClass } from '@/components/button';
import { Details } from '@/components/details';
import { ErrorMessage, Field, SelectField } from '@/components/field';
import { SignedIn } from '@/components/signed-in';
import { formatAmount, parseAmount } from '@/lib/amount';
import type { TokenCode } from '@/lib/config';
import { sendTokens } from '@/lib/contract';
import { useAction } from '@/lib/use-action';
import { t } from '@/lib/language';

interface Transfer {
  token: TokenCode;
  to: string;
  amount: bigint;
}

export default function SendPage() {
  return <SignedIn>{(user) => <Send address={user.address} />}</SignedIn>;
}

function Send({ address }: { address: string }) {
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [token, setToken] = useState<TokenCode>('XLM');
  const [review, setReview] = useState<Transfer>();
  const [txHash, setTxHash] = useState<string>();
  const { pending, error, run } = useAction();

  async function check() {
    const recipient = to.trim();
    if (
      !StrKey.isValidEd25519PublicKey(recipient) &&
      !StrKey.isValidContract(recipient)
    ) {
      throw new Error(
        t('This is not a Stellar address. It starts with G or C and has 56 characters.', 'Bu bir Stellar adresi değil. Adres G ya da C ile başlar ve 56 karakterdir.'),
      );
    }
    if (recipient === address) throw new Error(t('This is your own address.', 'Bu senin kendi adresin.'));
    const units = parseAmount(amount);
    if (!units) throw new Error(t('Enter an amount above 0, like 10.', '0 üzerinde bir miktar yaz, örneğin 10.'));
    setReview({ token, to: recipient, amount: units });
  }

  const total = review && `${formatAmount(review.amount)} ${review.token}`;

  if (review && txHash) {
    return (
      <>
        <h1 className="text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">{t('Sent', 'Gönderildi')}</h1>
        <p className="mt-3 text-lg">{t(`${total} left your wallet.`, `${total} cüzdanından çıktı.`)}</p>
        <a
          href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
          target="_blank"
          rel="noreferrer"
          className="mt-3 block underline underline-offset-4"
        >
          {t('See it on Stellar', "Stellar'da gör")}
        </a>
        <Link href="/wallet" className={`mt-6 w-full ${buttonClass()}`}>
          {t('Back to wallet', 'Cüzdana dön')}
        </Link>
      </>
    );
  }

  if (review) {
    return (
      <>
        <h1 className="text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">{t('Check and send', 'Kontrol et ve gönder')}</h1>
        <Details rows={[[t('Amount', 'Miktar'), total ?? '']]} />
        <h2 className="mt-4 font-semibold">{t('To', 'Alıcı')}</h2>
        <p className="mt-1 rounded-xl bg-surface p-4 break-all">{review.to}</p>
        <p className="mt-4">
          {t('Nobody can undo this. Compare the address with the one you were given.', 'Bunu kimse geri alamaz. Adresi sana verilenle karşılaştır.')}
        </p>
        <Button
          className="mt-6 w-full"
          disabled={pending !== null}
          onClick={() =>
            void run('send', async () =>
              setTxHash(await sendTokens(address, review)),
            )
          }
        >
          {pending === 'send' ? t('Sending', 'Gönderiliyor') : t(`Send ${total}`, `${total} gönder`)}
        </Button>
        <Button
          variant="secondary"
          className="mt-3 w-full"
          disabled={pending !== null}
          onClick={() => setReview(undefined)}
        >
          {t('Change', 'Değiştir')}
        </Button>
        <ErrorMessage>{error}</ErrorMessage>
      </>
    );
  }

  return (
    <>
      <h1 className="text-4xl leading-[1.05] font-bold tracking-[-0.035em] sm:text-5xl">{t('Send', 'Gönder')}</h1>
      <form
        className="mt-6 space-y-5"
        onSubmit={(event) => {
          event.preventDefault();
          void run('check', check);
        }}
      >
        <Field
          label={t('Stellar address', 'Stellar adresi')}
          required
          autoComplete="off"
          spellCheck={false}
          hint={t('Starts with G or C. An exchange may also need a memo, which this wallet cannot send.', 'G ya da C ile başlar. Borsalar ayrıca memo isteyebilir, bu cüzdan memo gönderemez.')}
          value={to}
          onChange={(event) => setTo(event.target.value)}
        />
        <div className="grid grid-cols-2 gap-4">
          <Field
            label={t('Amount', 'Miktar')}
            required
            inputMode="decimal"
            autoComplete="off"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
          />
          <SelectField
            label={t('Currency', 'Para birimi')}
            value={token}
            onChange={(event) => setToken(event.target.value as TokenCode)}
          >
            <option>XLM</option>
            <option>USDC</option>
          </SelectField>
        </div>
        <Button type="submit" className="w-full">
          {t('Review', 'Gözden geçir')}
        </Button>
        <ErrorMessage>{error}</ErrorMessage>
      </form>
    </>
  );
}
