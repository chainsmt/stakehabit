# DoraHacks submission

**Name:** StakeHabit

**One line:** Keep the habit or pay your friend: a two-person habit duel with the
stakes in a Soroban contract.

**Links**

- App: https://stakehabit-app.vercel.app
- Demo that plays itself, one click and no wallet: https://stakehabit-app.vercel.app/demo
- Code: https://github.com/chainsmt/stakehabit
- Film (two and a half minutes, English voice): https://github.com/chainsmt/stakehabit/blob/main/docs/film.mp4
- Judge guide: https://github.com/chainsmt/stakehabit/blob/main/JUDGE.md
- Main contract (Testnet): `CAF3LJLV5IUDLTUPNFZEC6IQXBNSZU5NWD52NIVSC5MFSXBF6XLDW7WM`
- Practice contract (Testnet): `CBUPOMV6BVJ6RZLETKFPMEHVQKAPHXGWQB5TXZVN4TVUUEBMNJNPP2SG`

**Description**

Most habit apps cost nothing to ignore. Field studies show that people who stake
their own money change more, but only 11 to 14 percent accept such an offer.
StakeHabit makes it a duel with a friend, so you can also win.

This is new ground for Stellar. We searched the LumenLoop directory of 728 Stellar
projects and found no app for staking on habits. The three prototypes we found on
GitHub need a web wallet and a referee. StakeHabit needs neither: a fingerprint
opens the wallet, both friends see both numbers, and the contract pays by itself.

What it can bring: people who did not come for crypto. A duel needs two people,
so every player brings another, and a seven-day duel is 17 contract calls on
Stellar.

Two friends stake the same amount of XLM or USDC and report their number every
day. After the last day, a Soroban contract pays the pool to the one with more
successful days. A tie returns both stakes. There is no referee to find and no
claim step.

To see the whole system, open /demo and press start. Two scripted players open
wallets, stake, check in, and get paid in about three minutes. One screen shows
when money leaves a wallet, when Stellar confirms each of the 13 real Testnet
transactions, and how the contract refuses an early payout. You need no wallet
for it.

You can also play yourself in four minutes: open the app, create a wallet with a
Passkey, and press "Play a practice round". You stake 5 test XLM against our
practice opponent, check in on two one-minute days, and receive the payout.
Every step links to its transaction, and your browser can check the score directly
against Stellar. The app works in English and Turkish. There is no extension, no
seed phrase, and no network fee.

From a terminal, `pnpm install && pnpm demo` plays a challenge on Testnet with
new accounts and shows the contract refusing eight attempts to break the rules.
GitHub plays the same challenge on every push, and rebuilds the contract from its
source to show that it is byte for byte the deployed one:
https://github.com/chainsmt/stakehabit/actions

Does a duel get more people to start than a deposit? The app asks everybody who
finishes a practice round. Of the first 11 people who answered, 10 would start a
duel, 1 a deposit, and nobody neither (29 December 2026, people we invited). The
live count is public: https://stakehabit-app.vercel.app/api/survey

What it uses on Stellar: Soroban, OpenZeppelin smart accounts with Passkeys and
backup Passkeys, sponsored transactions through the OpenZeppelin relayer, and
XLM and USDC through their asset contracts.
