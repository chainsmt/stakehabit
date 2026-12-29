import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal';

export const metadata: Metadata = { title: 'Privacy Policy | StakeHabit' };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      updated="29 December 2026"
      sections={[
        [
          'What we store',
          <ul key="l" className="list-disc space-y-2 pl-5">
            <li>The name you enter.</li>
            <li>
              Your wallet address and the public part of your Passkey. Your
              fingerprint, face, PIN, and private key never leave your device.
            </li>
            <li>The names you give to backup Passkeys.</li>
            <li>Your challenges, check-ins, and notes.</li>
            <li>
              Your answer to the question after a practice round, if you give
              one. We publish only how many people chose each answer.
            </li>
            <li>
              Feedback that you send, and your first name if you let us publish
              it. Without that permission we do not publish it.
            </li>
            <li>
              If you turn on reminders, the address where your browser receives
              messages, and which reminders were sent.
            </li>
            <li>
              Whether each sponsored transaction succeeded, without a link to
              you.
            </li>
          </ul>,
        ],
        [
          'Who can see it',
          <>
            <p>
              Your friend sees your name, check-ins, and notes in the
              challenges you share. Anyone with an invitation link sees your
              name and the terms of that challenge.
            </p>
            <p>
              Stellar is a public network. Anyone can see your wallet address,
              balances, stakes, when you check in, and whether each day was successful. Your name,
              the numbers you report, and your notes are never written to
              Stellar.
            </p>
          </>,
        ],
        [
          'Services we use',
          <p key="p">
            Vercel hosts the app and Neon hosts the database, both in
            Frankfurt. OpenZeppelin submits sponsored transactions. Your
            browser also contacts a Stellar server directly to read balances.
            Reminders pass through the push service of your browser, such as
            Google, Apple, or Mozilla. They are encrypted, so it cannot read
            them. These services receive technical data such as your IP
            address.
          </p>,
        ],
        [
          'Cookies and browser storage',
          <p key="p">
            One cookie keeps you signed in for up to 7 days. Your browser also
            stores your wallet connection and the invitation links you create.
            There is no advertising or tracking.
          </p>,
        ],
        [
          'Deleting your data',
          <p key="p">
            Close your account in Profile at any time when you have no open or
            active challenge. This erases your name, check-in numbers, notes,
            Passkey data, survey answer, reminders, and the feedback you sent while signed in. Finished challenges stay visible to your friend
            without your name. Records on Stellar cannot be deleted by anyone.
          </p>,
        ],
      ]}
    />
  );
}
