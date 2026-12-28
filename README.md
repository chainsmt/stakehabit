# StakeHabit

Challenge a friend to a daily habit and stake XLM or USDC on it. Whoever has
more successful days takes the pool; a tie returns both stakes.

**Try it: https://stakehabit-app.vercel.app** (Stellar Testnet, so stakes have
no real value). You need a device with a Passkey, such as Face ID, Touch ID, or
Windows Hello. There is nothing to install, and "Add test XLM" in Wallet gives
you a balance.

![The StakeHabit welcome page with an example challenge](docs/images/welcome.png)

### Try it in two minutes

1. Create a wallet, open **Wallet**, and press "Add test XLM".
2. Create a challenge and copy the invitation link.
3. Open the link in a second browser profile or on a phone, create a second
   wallet there, add test XLM, and join.
4. Both stakes are now in the contract. In **Wallet**, each line under "Stakes
   and payouts" links to its transaction.

The first day starts at the next midnight, so a payout on the live site takes
more than a day. To see a whole challenge in minutes, run the end-to-end tests
below, which use a contract with 45-second days.

You can also turn on reminders, add a backup Passkey, send tokens to another
wallet, and start a rematch with the same terms.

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
own. That this raises the number of people who start is our hypothesis. The
studies above did not test it, and our pilot will
(`infrastructure/metrics.sql`).

There is also money in this market. [Moonwalk Fitness](https://fortune.com/crypto/2024/10/24/fitness-app-moonwalk-that-pays-crypto-for-step-tracking-raises-3-4-million-from-hack-vc),
where people deposit crypto on step goals, raised $3.4 million on Solana.

## Why Stellar

- **Nobody has to hold the pot.** Between friends, one person usually keeps the
  money. Here a Soroban contract does, and it can only pay the two players.
- **No wallet to install, no fees to pay.** Passkey smart accounts open with a
  fingerprint, and a relayer sponsors the transactions.
- **USDC.** People can stake something with a stable price.

## What already exists on Stellar

We looked before claiming a gap. In the [LumenLoop directory](https://github.com/lumenloop/stellar-ecosystem-db)
of 728 Stellar projects (snapshot of June 2026), we found no app for staking on
habits. The closest funded ones are Stride (rewards for fitness) and Vaquita
(savings). On GitHub there are Testnet prototypes with the same basic idea.
This is how they describe themselves, as of 29 December 2026:

| | Who decides | Wallet | Result |
|---|---|---|---|
| **StakeHabit** | Both players report, the higher score wins | Passkey, no install | Friend against friend, paid out automatically |
| [Forfeit](https://github.com/0xafrolite/forfeit-stellar) | A referee reviews photos and videos | Web wallet such as Freighter | Finishers claim the pot, or it goes to charity |
| [Lumenpact](https://github.com/LumenpactHQ/lumenpact) | A judge | Freighter, xBull, or Albedo | Refund, or the stake goes to a penalty address |
| [PledgeKeep](https://github.com/starboytiimz/pledgekeep) | A referee | Freighter | Refund, or the stake goes to a chosen recipient |

What we add is the part that lets someone outside crypto use it with a friend:
no extension, no seed phrase, no fees, no third person to find, and no claim
step at the end. The price is trust. Check-ins are self-reported, so StakeHabit
is for people who trust each other, and the app says so before anyone stakes.

## Proof that it works

We ran all of this on Stellar Testnet with our own test wallets:

| What happened | Transaction |
|---|---|
| A stake is locked by the live contract | [fb07bf22…](https://stellar.expert/explorer/testnet/tx/fb07bf22159e6884d70be2d20964a808172a7b9a091a04529acd4d19921d7bea) |
| A friend joins with the same stake | [6111ba7a…](https://stellar.expert/explorer/testnet/tx/6111ba7a0ccfd3a1d538aefebb25ec729473c51f6e85c7c3d676ca413337bc2e) |
| An open challenge is cancelled and refunded | [639776e3…](https://stellar.expert/explorer/testnet/tx/639776e306fa208179ad81ed40108ec5cd0ab72de048eb471e52bb710811defc) |
| A challenge is settled after its last day | [c85a7aba…](https://stellar.expert/explorer/testnet/tx/c85a7aba0588359bc16c3d53a6d93184e5f020932ae07e7d6106b7deedb0cc58) |
| The winner's token balance is frozen, so the contract keeps the payout | [878fb94c…](https://stellar.expert/explorer/testnet/tx/878fb94c28779dcb4e4cb5195fd2b2db588ac59b6aa7bec584ac8eba418488fa) |
| The winner claims it later | [df4eefe9…](https://stellar.expert/explorer/testnet/tx/df4eefe90a3d6508607359d7dd2f58f5891db519c258191fb76b6267ad3cf5a1) |

The last three ran on a copy of the contract with 45-second days, because a day
on the live contract takes 24 hours. Live contract:
[`CAF3LJLV…`](https://stellar.expert/explorer/testnet/contract/CAF3LJLV5IUDLTUPNFZEC6IQXBNSZU5NWD52NIVSC5MFSXBF6XLDW7WM).
All addresses are in [`infrastructure/README.md`](infrastructure/README.md).

Tests: 19 for the contract, 30 for the API, 24 for the web app, and 9 end-to-end
tests that create real Passkey wallets and move funds on Testnet.

Two findings from that testing:

- Transaction simulation underestimates the write limit when a transfer inside
  the contract fails. A frozen winner therefore blocked the settlement, until
  the API raised the limit (`withPayoutHeadroom` in
  `apps/api/src/stellar/stellar.service.ts`).
- Adding a second Passkey to the same rule of an OpenZeppelin smart account
  makes *both* necessary for every transaction. A backup added that way locks
  the wallet, so each Passkey gets a rule of its own (`apps/web/src/lib/passkeys.ts`).

## Limits

- Testnet only. Real money needs an independent audit and legal advice first.
- Check-ins are not verified. Connecting fitness apps is on the roadmap.
- The server records each day's result with a verifier key, so players trust it
  for the score. It cannot take the stakes: the contract only pays the players.

## Code

| Folder | Contents |
|---|---|
| `contracts/` | Soroban contract that holds stakes and pays out |
| `apps/api/` | NestJS API: sessions, challenges, check-ins, and the verifier job |
| `apps/web/` | Next.js web app with Passkey wallets |
| `infrastructure/` | Testnet deployment and contract addresses |
| `docs/PRD.md` | Product requirements |

## Run locally

Needs Node.js 22.18+, pnpm, and PostgreSQL. Contract work also needs Rust and
the Stellar CLI.

```bash
pnpm install
createdb stakehabit
cp apps/api/.env.example apps/api/.env   # then fill in the empty values
pnpm --filter @stakehabit/api build
pnpm --filter @stakehabit/api db:deploy
pnpm dev
```

Open http://localhost:3000. The verifier key must belong to the contract in
`STAKEHABIT_CONTRACT_ID`; deploy your own with `infrastructure/deploy-testnet.sh`.

## Test

```bash
pnpm test                                  # API and web unit tests
(cd contracts && cargo test)               # contract tests
pnpm --filter @stakehabit/web test:e2e     # full flow on Testnet, about 5 minutes; needs the Stellar CLI
```
