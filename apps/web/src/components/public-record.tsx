'use client';

import { useEffect, useState } from 'react';
import { api, type Challenge, type PublicRecord } from '@/lib/api';
import { readResult, readTarget } from '@/lib/contract';
import { checkScore, type ScoreCheck } from '@/lib/score-check';
import { useAction } from '@/lib/use-action';
import { Button } from './button';
import { ErrorMessage } from './field';
import { Panel } from './ui';
import { t } from '@/lib/language';

/** Links every step to its transaction, so nobody has to trust this page. */
export function PublicRecordList({ challenge }: { challenge: Challenge }) {
  const [records, setRecords] = useState<PublicRecord[]>([]);
  const { error, run } = useAction();
  // The parent loads the challenge again regularly, which updates the list.
  useEffect(
    () =>
      void run('load', async () =>
        setRecords(await api.challengeRecord(challenge.id)),
      ),
    [challenge, run],
  );

  if (records.length === 0) return <ErrorMessage>{error}</ErrorMessage>;
  return (
    <Panel title={t('Record on Stellar', 'Stellar kaydı')}>
      <ol className="mt-2 divide-y divide-line">
        {records.map(({ id, text, txHash }) => (
          <li key={id} className="flex justify-between gap-4 py-2">
            <span className="min-w-0 break-words">{translate(text)}</span>
            <a
              href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
              target="_blank"
              rel="noreferrer"
              className="font-semibold whitespace-nowrap underline underline-offset-4"
            >
              {t('Transaction', 'İşlem')}
            </a>
          </li>
        ))}
      </ol>
      {hasResults(challenge) && <CheckScore challenge={challenge} />}
    </Panel>
  );
}

/** The practice opponent has an English name in the database. */
function translate(text: PublicRecord['text']): string {
  return t(text.en, text.tr.replace(/^Practice opponent|(?<=: )Practice opponent$/, 'Otomatik rakip'));
}

function hasResults({ creator, opponent }: Challenge): boolean {
  return [creator, opponent].some((side) =>
    side?.days.some((day) => day.success !== null),
  );
}

/** Compares the numbers on this page with Stellar, in this browser. */
function CheckScore({ challenge }: { challenge: Challenge }) {
  const [check, setCheck] = useState<ScoreCheck>();
  const { pending, error, run } = useAction();
  return (
    <div className="mt-3 border-t border-line pt-4">
      <p className="text-muted">
        {challenge.referee
          ? t('A contract counted what you both signed. Your browser can read the results from Stellar and compare them with the numbers above.', "İkinizin imzaladıklarını bir sözleşme saydı. Tarayıcın sonuçları Stellar'dan okuyup yukarıdaki sayılarla karşılaştırabilir.")
          : t('Our server records the results. Your browser can read them from Stellar and compare them with the numbers above.', "Sonuçları sunucumuz kaydeder. Tarayıcın onları Stellar'dan okuyup yukarıdaki sayılarla karşılaştırabilir.")}
      </p>
      <Button
        variant="secondary"
        className="mt-4 w-full"
        disabled={pending !== null}
        onClick={() =>
          void run('check', async () => {
            const target = await readTarget(challenge);
            setCheck(
              await checkScore(challenge, target, (address, day) =>
                readResult(challenge, address, day),
              ),
            );
          })
        }
      >
        {pending ? t('Reading from Stellar', "Stellar'dan okunuyor") : t('Check the score myself', 'Skoru kendim kontrol edeyim')}
      </Button>
      <div role="status">{check && <CheckResult {...check} />}</div>
      <ErrorMessage>{error}</ErrorMessage>
    </div>
  );
}

function CheckResult({ matching, wrong, skipped }: ScoreCheck) {
  return (
    <>
      {wrong.length > 0 ? (
        <p className="mt-4 font-semibold text-alert">
          {t('These results do not match Stellar:', 'Stellar ile uyuşmayan sonuçlar:')}{' '}
          {wrong.join('; ')}.
        </p>
      ) : (
        <p className="mt-4 font-semibold">
          {t(
            `${matching === 1 ? '1 result matches' : `${matching} results match`} Stellar, and none differ.`,
            `${matching} sonuç Stellar ile uyuşuyor, farklı olan yok.`,
          )}
        </p>
      )}
      {skipped > 0 && (
        <p className="mt-1 text-muted">
          {t(
            `${skipped} could not be checked, because this page does not have the number.`,
            `${skipped} sonuç kontrol edilemedi, çünkü sayısı bu sayfada yok.`,
          )}
        </p>
      )}
    </>
  );
}
