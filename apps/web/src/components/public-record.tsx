'use client';

import { useEffect, useState } from 'react';
import { api, type Challenge, type PublicRecord } from '@/lib/api';
import { readResult, readTarget } from '@/lib/contract';
import { checkScore, type ScoreCheck } from '@/lib/score-check';
import { useAction } from '@/lib/use-action';
import { Button } from './button';
import { ErrorMessage } from './field';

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
    <section className="mt-10" aria-label="Record on Stellar">
      <h2 className="text-xl font-bold">Record on Stellar</h2>
      <ol className="mt-2 divide-y divide-line">
        {records.map(({ id, text, txHash }) => (
          <li key={id} className="flex justify-between gap-4 py-2">
            <span className="min-w-0 break-words">{text}</span>
            <a
              href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
              target="_blank"
              rel="noreferrer"
              className="font-semibold whitespace-nowrap underline underline-offset-4"
            >
              Transaction
            </a>
          </li>
        ))}
      </ol>
      {hasResults(challenge) && <CheckScore challenge={challenge} />}
    </section>
  );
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
    <div className="mt-5 rounded-2xl bg-surface p-5">
      <p className="text-muted">
        Our server records the results. Your browser can read them from Stellar
        and compare them with the numbers above.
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
        {pending ? 'Reading from Stellar' : 'Check the score myself'}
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
          These results do not match Stellar: {wrong.join('; ')}.
        </p>
      ) : (
        <p className="mt-4 font-semibold">
          {matching === 1 ? '1 result matches' : `${matching} results match`}{' '}
          Stellar, and none differ.
        </p>
      )}
      {skipped > 0 && (
        <p className="mt-1 text-muted">
          {skipped} could not be checked, because the player closed their
          account.
        </p>
      )}
    </>
  );
}
