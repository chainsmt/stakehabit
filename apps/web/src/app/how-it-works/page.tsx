import type { Metadata } from 'next';
import Link from 'next/link';
import { LegalPage } from '@/components/legal';

export const metadata: Metadata = { title: 'How it works | StakeHabit' };

export default function HowItWorksPage() {
  return (
    <LegalPage
      title="How it works"
      sections={[
        [
          'A challenge from start to end',
          <ol key="steps" className="list-decimal space-y-2 pl-6">
            <li>
              Pick a daily target, like 20 pages for 7 days, and stake on it.
            </li>
            <li>
              Send the link to one friend. They have 48 hours to join with the
              same stake. Until then you can cancel and get yours back.
            </li>
            <li>
              The first day starts at the next midnight in your time zone. You
              both enter your number every day.
            </li>
            <li>
              Whoever reached the target on more days gets both stakes. With
              the same number of days, both stakes go back.
            </li>
          </ol>,
        ],
        [
          'Can I try it alone?',
          <p key="p">
            Yes. A practice round under Challenges takes about four minutes. You
            play two one-minute days against an account of ours, with test XLM
            and the same contract code.
          </p>,
        ],
        [
          'Who holds the stakes?',
          <p key="p">
            A contract on the Stellar network. It can only pay the two of you,
            and nobody at StakeHabit can take the stakes out.
          </p>,
        ],
        [
          'Can my friend cheat?',
          <p key="p">
            Yes. Numbers are self-reported, nobody checks them, and you cannot
            reject them. You both see every number, so play with someone you
            trust.
          </p>,
        ],
        [
          'What if I forget a check-in?',
          <p key="p">
            The day counts as missed. You can enter or change a number only
            until that day ends. Turn on reminders in Profile to get a message
            before that.
          </p>,
        ],
        [
          'When do I get paid?',
          <p key="p">
            On its own, usually within a few hours after the last day. You do
            not have to do anything.
          </p>,
        ],
        [
          'Is this real money?',
          <p key="p">
            No. StakeHabit runs on Stellar Testnet. Add test XLM in Wallet, it
            is free and has no value.
          </p>,
        ],
        [
          'What is a Passkey?',
          <p key="p">
            Your fingerprint, face, or screen lock instead of a password. It
            opens your wallet and approves every stake. Add a backup under
            Wallet, because StakeHabit cannot restore a lost Passkey.
          </p>,
        ],
        [
          'What does it cost?',
          <p key="p">
            Nothing. StakeHabit pays the network fees and takes no share of
            the stakes.
          </p>,
        ],
        [
          'Ready?',
          <p key="p">
            <Link href="/start" className="font-semibold underline underline-offset-4">
              Start with StakeHabit
            </Link>
          </p>,
        ],
      ]}
    />
  );
}
