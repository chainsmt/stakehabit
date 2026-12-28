import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal';

export const metadata: Metadata = { title: 'Terms of Service | StakeHabit' };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      updated="29 December 2026"
      sections={[
        [
          'A test service',
          <p key="p">
            StakeHabit is a pilot that runs only on Stellar Testnet. Test XLM
            and test USDC have no monetary value and cannot be exchanged for
            money. Do not send real assets to a StakeHabit wallet. Testnet is
            reset from time to time, which deletes every wallet and challenge.
          </p>,
        ],
        [
          'How a challenge works',
          <p key="p">
            Two people stake the same amount. The person with more successful
            days receives both stakes. With an equal number of days, both
            stakes are returned. You can cancel until your friend joins. After
            that nobody can leave early, and a day without a check-in counts
            as missed.
          </p>,
        ],
        [
          'Check-ins rest on trust',
          <>
            <p>
              Check-ins are self-reported. StakeHabit does not verify them, and
              neither person can reject the other&apos;s. Only challenge
              someone you trust.
            </p>
            <p>
              StakeHabit&apos;s server records each day&apos;s result on
              Stellar, so you also trust it to record results correctly. It can
              influence who wins, but it can never send a stake to anyone other
              than the two of you.
            </p>
          </>,
        ],
        [
          'Your wallet',
          <p key="p">
            Your wallet is controlled by your Passkey alone. StakeHabit has no
            copy and cannot restore it. You can add backup Passkeys. If you
            lose all of them, you lose access to the wallet.
          </p>,
        ],
        [
          'Fair use',
          <p key="p">
            StakeHabit pays the network fees for you. Do not use that for
            anything other than your own wallet and challenges, and do not
            write anything unlawful or abusive in names, challenges, or notes.
          </p>,
        ],
        [
          'No guarantee',
          <p key="p">
            The pilot is provided as it is. It may be unavailable, change, or
            end at any time. The contract and the wallet software have not been
            independently audited.
          </p>,
        ],
      ]}
    />
  );
}
