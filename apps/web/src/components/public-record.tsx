'use client';

import { useEffect, useState } from 'react';
import { api, type Challenge, type PublicRecord } from '@/lib/api';
import { useAction } from '@/lib/use-action';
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
      <ol className="mt-2 divide-y-2 divide-line">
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
    </section>
  );
}
