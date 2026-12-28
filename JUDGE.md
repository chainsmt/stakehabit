# For judges

StakeHabit is a duel over a daily habit. Two friends stake the same amount, both
check in every day, and a Soroban contract pays the pool to the one with more
successful days. It runs on Stellar Testnet.

## Four minutes, alone, on the live site

1. Open https://stakehabit-app.vercel.app/start, enter a name, and create a wallet.
   You need a Passkey (Face ID, Touch ID, Windows Hello, or a screen lock).
   There is no extension and no seed phrase.
2. Press **Play a practice round**. It adds test XLM if you have none, stakes 5
   XLM, and an account of ours stakes against you.
3. A day lasts one minute. Report 10 or more push-ups on both days.
4. You win 10 XLM, usually within half a minute after day 2. Under **Record on
   Stellar**, every step links to its transaction, and **Check the score
   myself** compares all results with Stellar in your browser.

Skip both check-ins and you lose the stake. Check in once and it is a tie.

The practice contract runs the same code as the main one, with one-minute days
instead of 24 hours. The opponent is scripted and the app says so.

## Two minutes, in a terminal

Needs Node.js 22.18+ and pnpm. No keys, no database, no configuration.

```bash
pnpm install && pnpm demo
```

It compares `contracts/stakehabit.wasm` with the live contract, deploys a new
copy with 20-second days, plays a challenge between two new accounts, and
checks the payout. On the way it tries to break the rules eight times:

| Attempt | Contract error |
|---|---|
| Join without the invitation | `InvalidInvite` |
| Play against yourself | `SameParticipant` |
| Join a full challenge | `InvalidStatus` |
| Our server reports a day before it ends | `DayNotClosed` |
| Ask for the payout early | `NotFinalizable` |
| Our server changes a recorded result | `ResultExists` |
| Our server gives a score to an outsider | `NotParticipant` |
| Settle twice | `InvalidStatus` |

## The whole app on your machine

Needs Docker as well, or your own PostgreSQL in `DATABASE_URL`.

```bash
pnpm install && pnpm bootstrap && pnpm dev
```

`bootstrap` creates Testnet accounts, deploys contracts for them, requests a key
for fee sponsorship, and writes `apps/api/.env`. Then open
http://localhost:3000. Days last three minutes in challenges with a friend and
one minute in practice rounds.

## Where to look in the code

| Question | File |
|---|---|
| Who can move the stakes? | `contracts/stakehabit/src/lib.rs`: `finalize_challenge`, `cancel_challenge`, `claim` |
| What if a payout fails? | `pay` in the same file, and `blocked_recipient_does_not_block_the_other` in `test.rs` |
| Does the pool always add up? | `every_outcome_pays_out_exactly_the_pool` in `test.rs` |
| How can a player catch a dishonest server? | `apps/web/src/lib/score-check.ts` |
| Which transactions do we sponsor? | `apps/api/src/relay/relay-policy.ts` |
| How do backup Passkeys work? | `apps/web/src/lib/passkeys.ts` |

## What is not done

- **Check-ins are not verified.** Players report their own numbers and trust each
  other. The app says this before anyone stakes.
- **The server decides the score within the rules above.** It holds the verifier
  key, so a dishonest server could report a wrong result once per day. It cannot
  pay anyone except the two players.
- **No Mainnet.** The contract has not been audited, and staking real money on
  habits needs legal advice first.
- **No users yet.** All transactions so far come from our own tests.
- Reminders were tested in Chrome on a computer, not on an iPhone.
