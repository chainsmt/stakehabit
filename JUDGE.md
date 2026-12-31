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
| Innovation | The players sign their own days with a Passkey, and a contract without an owner counts them. No person, no server, and no key decides the score. A duel instead of a deposit, with no extension, no fee, and no claim step | [Comparison](README.md#what-already-exists-on-stellar), [`contracts/referee`](contracts/referee/src/lib.rs), and `pnpm demo`, where our own server fails to write a result |
| Market fit | Studies show that stakes work and that few people start. In a trial with 602 adults, competition was the only game with a significant effect after it ended. Of the first 14 people who finished a practice round and answered, 12 would start a duel, 1 a deposit, and 1 neither | [Studies and answers](README.md#the-problem), and the live count at [/api/survey](https://stakehabit-app.vercel.app/api/survey) |
| Code quality | The deployed contracts are the ones in this repository, and every push is linted and tested | [CI](https://github.com/chainsmt/stakehabit/actions/workflows/ci.yml): the `reproduce` job rebuilds both contracts and compares the bytes |

## Three minutes, one click, on the live site

Open https://stakehabit-app.vercel.app/demo and press **Start the demo**. You need
no wallet, no account, and no Passkey. Two scripted players then use the whole
system in front of you:

1. Each gets a new smart account, and signs in to our API with its Passkey.
2. Both receive test XLM and stake 10 XLM in the contract.
3. They sign their pages for three days of 30 seconds. The page also asks for an
   early payout and signs a day that is over. The contracts refuse both.
4. A contract counts the signatures of each day, and the pool of 20 XLM is paid.
5. Your browser compares all six results with Stellar.

Everything happens on one screen, one event at a time: the money leaves a wallet
when Stellar confirms the transaction. All 16 transactions have a link. The
accounts, the sponsored transactions, the sessions, and the job are the ones that
people use. What is scripted: the two players and their numbers. Their Passkeys
are keys in the page's memory, so nothing asks for your fingerprint. The code is
in `apps/web/src/lib/showcase.ts`.

## Three minutes, alone, on the live site

The same steps with pictures: https://stakehabit-app.vercel.app/try

1. Open https://stakehabit-app.vercel.app/play, enter a name, and create a wallet.
   You need a Passkey (Face ID, Touch ID, Windows Hello, or a screen lock).
   There is no extension and no seed phrase.
2. Press **Play a practice round**. It adds test XLM if you have none, stakes 5
   XLM, and an account of ours stakes against you.
3. The round has one day, which lasts one minute. Enter 10 or more push-ups, and
   sign with your Passkey. The app asks one question while the payout is on its way.
4. You win 10 XLM, usually within half a minute after the day. Under **Record on
   Stellar**, every step links to its transaction, and **Check the score
   myself** compares all results with Stellar in your browser.

Skip the check-in and it is a tie, because the opponent misses the target too.

The practice contract runs the same code as the main one, with one-minute days
instead of 24 hours. The opponent is scripted and the app says so.

## Two minutes, in a terminal

Needs Node.js 22.18+ and pnpm. No keys, no database, no configuration.

```bash
pnpm install && pnpm demo
```

It compares the files in `contracts/` with the live contracts, shows that no key
is the verifier or the admin of the live one, deploys new copies with 20-second
days, plays a challenge between two new accounts, and checks the payout. On the
way it tries to break the rules eleven times:

| Attempt | Contract error |
|---|---|
| Join without the invitation | `InvalidInvite` |
| Play against yourself | `SameParticipant` |
| Join a full challenge | `InvalidStatus` |
| Ask for the payout early | `NotFinalizable` |
| Sign in a duel of other people | `NotParticipant` |
| Have a day counted before it ends | `DayNotClosed` |
| Sign a day that is over | `DayNotOpen` |
| Our server writes a result itself | Needs the referee contract, no key can sign for it |
| Our server makes itself the referee | Needs the referee contract as well |
| Have a day counted twice | `ResultExists` |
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
| Who decides the score? | `contracts/referee/src/lib.rs`: `check_in` and `close_day` |
| How does the browser check the numbers? | `apps/web/src/lib/score-check.ts` |
| Which transactions do we sponsor? | `apps/api/src/relay/relay-policy.ts` |
| How do backup Passkeys work? | `apps/web/src/lib/passkeys.ts` |

## What you trust

It runs on Testnet with test money. Players report their own numbers, as friends
do, so you trust your friend. You do not have to trust us with the score or with
the stakes. The details are in [SECURITY.md](SECURITY.md).
