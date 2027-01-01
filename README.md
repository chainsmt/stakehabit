# StakeHabit

[![CI](https://github.com/chainsmt/stakehabit/actions/workflows/ci.yml/badge.svg)](https://github.com/chainsmt/stakehabit/actions/workflows/ci.yml)
[![Duel on Testnet](https://github.com/chainsmt/stakehabit/actions/workflows/testnet.yml/badge.svg)](https://github.com/chainsmt/stakehabit/actions/workflows/testnet.yml)

![Keep the habit or pay your friend. Green books and a kettlebell, the same set in navy, and a jar of coins between them](apps/web/src/app/opengraph-image.png)

Challenge a friend to a daily habit and stake XLM or USDC on it. Whoever has
more successful days takes the pool; a tie returns both stakes.

**Try it: https://stakehabit-app.vercel.app** (Stellar Testnet, so stakes have
no real value).

**Watch the whole system run: https://stakehabit-app.vercel.app/demo.** One click, no
wallet. Two scripted players open wallets, stake, check in, and get paid in about
three minutes. You see on one screen when money leaves a wallet, when Stellar
confirms each of the 16 real transactions, and how the contract refuses an early
payout and a late signature.

To play yourself, press "Play a practice round" to see a whole challenge alone in
about three minutes, from an empty wallet to the payout. The
[three-minute guide](https://stakehabit-app.vercel.app/try) shows every step, and
[feedback](https://stakehabit-app.vercel.app/feedback) needs no wallet.

Judging this for Stellar Hacks: Full Orbit? Start with [JUDGE.md](JUDGE.md).

<img src="docs/images/practice-round.gif" width="330" alt="A practice round: create a wallet with a Passkey, stake 5 XLM, check in on two days, and win 10 XLM">

This is a recording of the live site. The waiting times are sped up. There is
also a [narrated film of two and a half minutes](https://youtu.be/rLjLkW5AkII), and its [text](docs/narration.md).

## How it works

1. Pick a daily target, stake 1 to 100 XLM or 1 to 20 USDC, and send the link to
   a friend, who joins with the same stake.
2. Every day, both enter their number and sign it with a fingerprint. A contract
   counts the signatures. There is no referee, and our server has no say.
3. After the last day, the contract pays both stakes to the winner without
   anyone asking for it.

It is for friends who already compete, or keep promising each other to start.
There are also ready-made habits, reminders in English or Turkish, a record
against each friend with rematches, backup Passkeys, and transfers to other
wallets.

## The problem

Most habit apps cost nothing to ignore. Putting your own money at risk works
better for the people who are willing to do it:

- **It can last.** In a field experiment at a Fortune 500 company, paying
  people to use the gym had modest long-run effects at best. Workers who could
  also stake their own money still behaved differently a year later
  ([Royer, Stehr and Sydnor, 2015](https://doi.org/10.1257/app.20130327)).
- **It helps people quit.** Smokers who were offered a deposit that they would
  lose by smoking were 3 percentage points more likely to pass a test after six
  months, and the effect was still there after twelve
  ([Giné, Karlan and Zinman, 2010](https://doi.org/10.1257/app.2.4.213)).
- **Few people start.** Only 11% of those smokers accepted the offer. In a trial
  with 2,538 people, 13.7% accepted a program with a deposit, against 90% for
  one with rewards only. Among people who would accept either, deposits did
  better by 13.2 percentage points
  ([Halpern et al., 2015](https://doi.org/10.1056/NEJMoa1414293)).

So the open problem is getting people to start. Our answer is to make it a duel
with someone you know: you can win your friend's stake, and not only lose your
own. Trials without stakes show what a rival adds:

- **Competition lasts longest.** 602 adults played a step game for 24 weeks, with
  support from others, in teams, or against each other. The competitors gained the
  most, 920 steps a day more than the control group. After the game ended, only
  they still walked significantly more
  ([Patel et al., 2019](https://doi.org/10.1001/jamainternmed.2019.3505)).
- **Support alone did not help.** 790 students could attend exercise classes. In the
  groups that could compare themselves with others, attendance was 90% higher than
  in the groups that could not
  ([Zhang et al., 2016](https://doi.org/10.1016/j.pmedr.2016.08.008)).

Nobody in these studies had both a stake and a rival, so the app asks. In a practice
round, it asks what you would start with your own money.

| Answer, 31 December 2026 | People |
|---|---|
| A duel with a friend | 12 |
| A deposit alone | 1 |
| Neither | 1 |

These are the first 14 people who finished a round and answered. We invited them,
so it is a small first sign and not a study, and saying so is easier than staking.
Since 31 December, the question comes while the payout of the round is on its way,
and no longer after it. The app shows the two offers in random order and keeps counting in public at
[/api/survey](https://stakehabit-app.vercel.app/api/survey).

> "Your app is a great game. And I like the font."
>
> Asher Zeqi, developer, [on X](https://x.com/AZeqi94221/status/2138307188309586305), quoted with permission

> "I also like that you say plainly what people still have to trust."
>
> [@IamAlikeX](https://x.com/IamAlikeX), also building for Full Orbit, quoted with permission

The two of us tried each other's projects. They also wondered what stops a friend
from lying, and [the guide](https://stakehabit-app.vercel.app/try) has answered
that above its Start button since the same evening.

> "Nice work, that step does not lose people anymore."
>
> [@3kangaroo](https://x.com/3kangaroo), also building for Full Orbit, quoted with permission

They mean the first step, opening the wallet. In their test, it froze when no
Passkey prompt appeared. They told us on 31 December, and
[the fix](https://github.com/chainsmt/stakehabit/commit/8f9d53a) was live within the
hour, with a Cancel button and a timeout.

> "clean and sleek"
>
> [@eddy_phos](https://x.com/eddy_phos), on the app, also building for Full Orbit, quoted with permission

A tester also asked what holds two friends to their bet once it is made. Since
[the same day](https://github.com/chainsmt/stakehabit/commit/8011dcf), the screen
with the invitation link says it in three steps.

> "I think your passkey method is solid."
>
> [@stacks_inno](https://x.com/stacks_inno), also building for Full Orbit, quoted with permission

The two of us tried each other's projects. They played two rounds, signed out and
back in, and found zeros on the profile after two wins. Practice rounds do not count
there, and [now the page says so](https://github.com/chainsmt/stakehabit/commit/a6a0699).

> "I like the login way of passkey it's make user secure no need to connect wallet"
>
> [@0xZenoUsman](https://x.com/0xZenoUsman), after testing the app, quoted with permission

They also had to scroll to find the way into the app. The header now
[stays in view with a start button](https://github.com/chainsmt/stakehabit/commit/944db33),
which phones did not have there at all.

> "The idea to bet with money from the wallets is also good"
>
> [@milikdarren](https://x.com/milikdarren), after watching the demo, quoted with permission

They took the 16 boxes under the demo for days, although the duel lasts three.
The boxes now [say that they are transactions](https://github.com/chainsmt/stakehabit/commit/8c1915e).

> "Having any money in the process will motivate most people at least for awhile"
>
> [@jeflippiatt](https://x.com/jeflippiatt), who builds the goal app Rumblestrip, quoted with permission

They have not played a duel yet. This is what they saw while teaching people to
reach their goals, and their own app uses no bets.

## What it can change

- **For people:** a reason to start. A deposit alone can only cost you money. In a
  duel you can win, and the person on the other side is someone you know.
- **For Stellar:** new users who did not come for crypto. A wallet opens with a
  fingerprint, and a duel needs two people, so every player brings another.
- **For the network:** regular use. A seven-day duel is 24 contract calls: two
  stakes, 14 signed check-ins, seven counts, and one payout.

**Who starts first:** pairs who already compete, such as gym partners, running
friends, roommates, and couples. They have a rival, a shared goal, and a chat to send
the link to. That is also how it spreads: a duel needs two people, so each one starts
with an invitation, and a rematch or a duel with someone else is one tap away.

**How it could earn:** a small share of the pool, paid by the winner. This is a known
model: DietBet has kept [10 to 25% of a pot](https://www.mymoneyblog.com/dietbet-review.html).
Here a contract holds and pays the money, and network fees are small, so the share can
be much lower. Today StakeHabit takes nothing.

There is also money in this market. [Moonwalk Fitness](https://fortune.com/crypto/2024/10/24/fitness-app-moonwalk-that-pays-crypto-for-step-tracking-raises-3-4-million-from-hack-vc),
where people deposit crypto on step goals, raised $3.4 million on Solana.

## Why Stellar

- **Nobody has to hold the pot.** Between friends, one person usually keeps the
  money. Here a Soroban contract does, and it can only pay the two players.
- **No wallet to install, no fees to pay.** Passkey smart accounts open with a
  fingerprint, and a relayer sponsors the transactions.
- **USDC.** People can stake something with a stable price.

## What already exists on Stellar

**Among 728 Stellar projects, we found no app for staking on habits.** We searched
the [LumenLoop directory](https://github.com/lumenloop/stellar-ecosystem-db)
(snapshot of June 2026). The closest funded ones are Stride (rewards for fitness) and Vaquita
(savings). On GitHub there are Testnet prototypes with the same basic idea.
This is how they describe themselves, as of 29 December 2026:

| | Who decides | Wallet | Result |
|---|---|---|---|
| **StakeHabit** | The players: each signs their own days, and a contract counts | Passkey, no install | Friend against friend, paid out automatically |
| [Forfeit](https://github.com/0xafrolite/forfeit-stellar) | A referee reviews photos and videos | Web wallet such as Freighter | Finishers claim the pot, or it goes to charity |
| [Lumenpact](https://github.com/LumenpactHQ/lumenpact) | A judge | Freighter, xBull, or Albedo | Refund, or the stake goes to a penalty address |
| [PledgeKeep](https://github.com/starboytiimz/pledgekeep) | A referee | Freighter | Refund, or the stake goes to a chosen recipient |

Two things are new here.

**Nobody stands between the players and the score.** A daily habit needs an answer
every day, and in the projects above a person gives it. Here a second contract,
the [referee](contracts/referee/src/lib.rs), does. It accepts a day only with that
player's Passkey signature, and only while the day is open. When the day is over,
anyone can have it counted. Nobody else, including us and your friend, can add,
change, or hold back a day that is signed on Stellar. The referee is also the admin of the stakes contract and
has no function for that role, so there is no owner key. `pnpm demo` checks this
on the live contract.

**Someone outside crypto can use it with a friend.** No extension, no seed phrase,
no fees, no third person to find, and no claim step. Signing a day is one touch.

The price is trust in your friend. A signature proves who said it, not that it is
true. So StakeHabit is for people who trust each other, and the app says so before
anyone stakes.

## Proof that it works

One practice round on the live site, played by our own test wallet on 29 December
2026:

| What happened | Transaction |
|---|---|
| The player stakes 5 XLM from a Passkey wallet | [efb96f52…](https://stellar.expert/explorer/testnet/tx/efb96f525ab76b8943a1e40fd244a23a625f2e6513d419350b077b8ffbdafc36) |
| The practice opponent stakes 5 XLM | [7f0f605f…](https://stellar.expert/explorer/testnet/tx/7f0f605ff19c79bf45c0885d04ba10368f4cbff60c13aa3365ef91a1ed1c7c53) |
| The player signs day 1: target met | [8a4ba71d…](https://stellar.expert/explorer/testnet/tx/8a4ba71d0e8ce36b497fb58705254bc9b05a2b290f2363ad2369afcf4d5e9322) |
| The referee contract counts day 1 for both | [b36baec1…](https://stellar.expert/explorer/testnet/tx/b36baec14d270df90ddb24e7bad0e851f1bca855048b5dc8a419aec4de990740) |
| The player signs day 2: target met | [1b9c837b…](https://stellar.expert/explorer/testnet/tx/1b9c837b40397a562cedf5c8430bc3a432f1fbcfe5a60dfc526aa3e8d93a0fc7) |
| The opponent signs day 2: target missed | [b9f2b7c3…](https://stellar.expert/explorer/testnet/tx/b9f2b7c3f8ba0e5b8adbc6a701fb386c11c61a79972a6ccc86a75a09bd16de66) |
| The referee contract counts day 2 for both | [81a3d098…](https://stellar.expert/explorer/testnet/tx/81a3d098b8954f978ffbd7c2c5f3b64dda8f4eb875331345b398fcdf005c8166) |
| The contract pays 10 XLM to the winner, 5 seconds later | [3858d498…](https://stellar.expert/explorer/testnet/tx/3858d498186fec968512f053f728cd2561ae7b8e1264a8cdc72c3965429c82b5) |

Other cases, also with our own test wallets:

| What happened | Transaction |
|---|---|
| An open challenge is cancelled and refunded | [639776e3…](https://stellar.expert/explorer/testnet/tx/639776e306fa208179ad81ed40108ec5cd0ab72de048eb471e52bb710811defc) |
| The winner's token balance is frozen, so the contract keeps the payout | [878fb94c…](https://stellar.expert/explorer/testnet/tx/878fb94c28779dcb4e4cb5195fd2b2db588ac59b6aa7bec584ac8eba418488fa) |
| The winner claims it later | [df4eefe9…](https://stellar.expert/explorer/testnet/tx/df4eefe90a3d6508607359d7dd2f58f5891db519c258191fb76b6267ad3cf5a1) |

Main contract, with 24-hour days:
[`CAHPAJBX…`](https://stellar.expert/explorer/testnet/contract/CAHPAJBX6VBHZBQPNSDZPN3OPLYZQMDE5UKG22D2U5ZOSNM5SKH4JOOB).
Practice contract, with one-minute days:
[`CBAA5UBZ…`](https://stellar.expert/explorer/testnet/contract/CBAA5UBZFNEX6GETYF6DEVHUJV7Q6K7GSR7LUHPX7GCVI5HUT622X6HI).
Referee for both:
[`CA5RJM7I…`](https://stellar.expert/explorer/testnet/contract/CA5RJM7ITCJZHLZFENBPD7X53YGBMMMHNTENIWPCERSURLLX6DQQ3WZO).
`pnpm demo` compares the main contract and the referee with the files in
`contracts/`. All addresses are in [`infrastructure/README.md`](infrastructure/README.md).

On every push, GitHub builds both contracts from their source and compares them
with the deployed files ([CI](https://github.com/chainsmt/stakehabit/actions/workflows/ci.yml)),
and plays a new duel on Testnet with a link to each transaction
([Testnet](https://github.com/chainsmt/stakehabit/actions/workflows/testnet.yml)).

Tests: 32 for the contracts, 62 for the API, 57 for the web app, and 16 end-to-end
tests, most of which create real Passkey wallets and move funds on Testnet.

Two findings from that testing:

- Transaction simulation underestimates the write limit when a transfer inside
  the contract fails. A frozen winner therefore blocked the settlement, until
  the API raised the limit (`withPayoutHeadroom` in
  `apps/api/src/stellar/stellar.service.ts`).
- Adding a second Passkey to the same rule of an OpenZeppelin smart account
  makes *both* necessary for every transaction. A backup added that way locks
  the wallet, so each Passkey gets a rule of its own (`apps/web/src/lib/passkeys.ts`).

## Architecture

```mermaid
%%{init: {"flowchart": {"wrappingWidth": 320}}}%%
flowchart TB
  app["<b>Web app</b><br>Next.js, opened with a Passkey"]
  api["<b>API and background jobs</b><br>NestJS on Vercel"]
  db[("<b>PostgreSQL</b><br>check-ins, history")]
  relayer["<b>OpenZeppelin relayer</b><br>pays the network fees"]
  contract["<b>StakeHabit contract</b><br>Soroban, holds both stakes"]
  tokens["<b>XLM and USDC contracts</b>"]

  app -->|"check-ins, and calls signed by the wallet"| api
  api --- db
  referee["<b>Referee contract</b><br>counts signed days, has no owner"]

  api -->|"create, join, cancel, check in"| relayer
  relayer -->|"from each player's smart account"| contract
  relayer -->|"days signed by the players"| referee
  api -->|"asks to count a day"| referee
  referee -->|"daily results"| contract
  api -->|"asks for the payout"| contract
  contract -->|"stakes in, payout out"| tokens

  classDef ours fill:#15803d,stroke:#15803d,color:#ffffff
  classDef other fill:#e5e7eb,stroke:#9ca3af,color:#111827
  classDef chain fill:#111827,stroke:#6b7280,color:#ffffff
  class app,api ours
  class db,relayer other
  class contract,referee,tokens chain
```

Green runs on our server or in the browser, black runs on Stellar, and grey is
what we use from others. The browser also reads balances and results directly from Stellar.

One challenge from start to end:

```mermaid
sequenceDiagram
  actor A as You
  actor B as Your friend
  participant S as API and jobs
  participant R as Referee contract
  participant C as StakeHabit contract
  A->>C: create_challenge, stake deposited
  A->>B: Link with a secret
  B->>C: join_challenge with the secret, same stake
  loop Every day
    A->>R: check_in, signed by you: met or missed
    B->>R: check_in, signed by your friend
    Note over A,S: The numbers go to the API only
    S->>R: close_day, which anyone can call
    R->>C: submit_daily_result for both
  end
  S->>C: finalize_challenge
  C->>A: Both stakes, if you have more successful days
```

A fee-sponsoring relayer carries the calls of both players, which the second
diagram leaves out.

- **The money never touches our server.** The contract holds both stakes and can
  only pay the two players. If a transfer fails, it keeps the amount for its
  owner to claim.
- **The players sign the score.** The stakes contract takes results from the referee
  contract only, and that one takes them from the players only.
- **The score is on Stellar, the numbers are not.** The contracts store met or
  missed for each day with a salted hash. The browser can compare the page with
  it.
- **The server is not needed for the payout.** The signed days are on Stellar, so
  anyone can call `close_day` and `finalize_challenge` when a duel ends.

The reasons behind these choices are in
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), and what you still have to trust
is in [`SECURITY.md`](SECURITY.md).

## Limits

- Testnet only. Real money needs an independent audit and legal advice first.
- Check-ins are not verified. Connecting fitness apps is on the roadmap.
- A day that somebody forgets to sign is a missed day, and nobody can repair it.
- The contracts have no owner. If we find a mistake in them, we cannot pause them,
  only point the app to new ones.

## Code

| Folder | Contents |
|---|---|
| `contracts/stakehabit` | Soroban contract that holds stakes and pays out |
| `contracts/referee` | Soroban contract that counts the days the players signed |
| `apps/api/` | NestJS API: sessions, challenges, check-ins, and the background jobs |
| `apps/web/` | Next.js web app with Passkey wallets |
| `infrastructure/` | Testnet deployment and contract addresses |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | How a challenge runs through all parts, and why |
| [`SECURITY.md`](SECURITY.md) | Who can do what, and what you still have to trust |
| [`apps/web/DESIGN.md`](apps/web/DESIGN.md) | Rules of the design |
| [`docs/PRD.md`](docs/PRD.md) | Product requirements |

## How to run

Needs Node.js 22.18+ and pnpm. To play a challenge on Testnet from the terminal,
in about two minutes and without any configuration:

```bash
pnpm install
pnpm demo
```

To run the whole app, start Docker first, or set `DATABASE_URL` to a PostgreSQL
database of your own:

```bash
pnpm bootstrap   # Testnet accounts, contracts, database, and apps/api/.env
pnpm dev         # http://localhost:3000
```

`bootstrap` writes every variable that is needed.
[`apps/api/.env.example`](apps/api/.env.example) explains them. To change the
contract you also need Rust and the Stellar CLI.

## Test

```bash
pnpm --filter @stakehabit/api build
pnpm lint && pnpm test                     # lint, API and web unit tests
(cd contracts && cargo test)               # contract tests
pnpm --filter @stakehabit/web test:e2e     # full flow on Testnet, about 5 minutes
```

The end-to-end tests need `apps/api/.env` from `pnpm bootstrap` and a browser
(`pnpm --filter @stakehabit/web exec playwright install chromium`). Stop
`pnpm dev` first. The USDC test also needs the Stellar CLI.

## License

[MIT](LICENSE)
