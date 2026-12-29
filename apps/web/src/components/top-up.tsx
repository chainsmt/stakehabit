'use client';

import { formatAmount } from '@/lib/amount';
import type { Balances } from '@/lib/balances';
import { TOKENS, type TokenCode } from '@/lib/config';
import { getKit, requireSuccess } from '@/lib/kit';
import { t } from '@/lib/language';
import { useAction } from '@/lib/use-action';
import { Button } from './button';
import { ErrorMessage } from './field';

export function AddTestXlm({
  onAdded,
  variant,
}: {
  onAdded: () => Promise<void>;
  variant?: 'secondary';
}) {
  const { pending, error, run } = useAction();
  return (
    <>
      <Button
        {...(variant && { variant })}
        disabled={pending !== null}
        onClick={() =>
          void run('fund', async () => {
            requireSuccess(await getKit().fundWallet(TOKENS.XLM.contract));
            await onAdded();
          })
        }
      >
        {pending ? t('Adding test XLM', 'Test XLM ekleniyor') : t('Add test XLM', 'Test XLM ekle')}
      </Button>
      <ErrorMessage>{error}</ErrorMessage>
    </>
  );
}

/** Appears when the wallet cannot pay a stake, with the way to fix it. */
export function MissingBalance({
  balances,
  token,
  stake,
  onAdded,
}: {
  balances: Balances | undefined;
  token: TokenCode;
  stake: bigint;
  onAdded: () => Promise<void>;
}) {
  if (!balances || balances[token] >= stake) return null;
  const [has, needs] = [balances[token], stake].map(formatAmount);
  return (
    <div className="rounded-2xl bg-surface p-5">
      <p className="font-semibold">
        {t(
          `Your wallet has ${has} ${token}, and this stake is ${needs} ${token}.`,
          `Cüzdanında ${has} ${token} var, yatırılacak miktar ${needs} ${token}.`,
        )}
      </p>
      <p className="mt-1 mb-4 text-muted">
        {token === 'XLM'
          ? t('Test XLM is free and takes a few seconds.', 'Test XLM ücretsizdir ve birkaç saniye sürer.')
          : t('Send test USDC to your wallet address, or stake XLM instead.', 'Cüzdan adresine test USDC gönder ya da XLM yatır.')}
      </p>
      {token === 'XLM' && <AddTestXlm onAdded={onAdded} />}
    </div>
  );
}
