# For judges

StakeHabit is a duel over a daily habit. Two friends stake the same amount, both
check in every day, and a Soroban contract pays the pool to the one with more
successful days. It runs on Stellar Testnet.

**Why it matters:** staking your own money helps people keep a habit, but few people
start ([studies](README.md#the-problem)). A duel gives them something to win. We
searched 728 Stellar projects and found no app for staking on habits
([comparison](README.md#what-already-exists-on-stellar)).

## The four criteria, and where to check each

| Criterion | What to look at | How to check it |
|---|---|---|
| Working product | A whole duel, from an empty wallet to the payout | [/demo](https://stakehabit-app.vercel.app/demo), or `pnpm install && pnpm demo`. GitHub plays one on every push: [Testnet runs](https://github.com/chainsmt/stakehabit/actions/workflows/testnet.yml) |
| Innovation | A duel instead of a deposit, with no referee, no extension, no fee, and no claim step. Your browser can check the server against Stellar | [Comparison](README.md#what-already-exists-on-stellar), and **Check the score myself** in a practice round |
| Market fit | Studies show that stakes work and that few people start. Of the first 11 people who finished a practice round and answered, 10 would start a duel and 1 a deposit | [Studies and answers](README.md#the-problem), and the live count at [/api/survey](https://stakehabit-app.vercel.app/api/survey) |
| Code quality | The deployed contract is the one in this repository, and every push is linted and tested | [CI](https://github.com/chainsmt/stakehabit/actions/workflows/ci.yml): the `reproduce` job rebuilds the contract and compares the bytes |

## Three minutes, one click, on the live site

Open https://stakehabit-app.vercel.app/demo and press **Start the demo**. You need
no wallet, no account, and no Passkey. Two scripted players then use the whole
system in front of you:

1. Each gets a new smart account, and signs in to our API with its Passkey.
2. Both receive test XLM and stake 10 XLM in the contract.
3. They report their pages for three days of 20 seconds. The page also asks the
   contract for an early payout, which it refuses.
4. The server job records six results and settles. The contract pays 20 XLM.
5. Your browser compares all six results with Stellar.

Everything happens on one screen, one event at a time: the money leaves a wallet
when Stellar confirms the transaction. All 13 transactions have a link. The
accounts, the sponsored transactions, the sessions, and the job are the ones that
people use. What is scripted: the two players and their numbers. Their Passkeys
are keys in the page's memory, so nothing asks for your fingerprint. The code is
in `apps/web/src/lib/showcase.ts`.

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

## What you trust

It runs on Testnet with test money. Players report their own numbers, as friends
do, and our server records whether the target was met. It cannot pay anyone except
the two players. The details are in [SECURITY.md](SECURITY.md).
