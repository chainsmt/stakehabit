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
- Main contract (Testnet): `CAHPAJBX6VBHZBQPNSDZPN3OPLYZQMDE5UKG22D2U5ZOSNM5SKH4JOOB`
- Referee contract (Testnet): `CA5RJM7ITCJZHLZFENBPD7X53YGBMMMHNTENIWPCERSURLLX6DQQ3WZO`
- Practice contract (Testnet): `CBAA5UBZFNEX6GETYF6DEVHUJV7Q6K7GSR7LUHPX7GCVI5HUT622X6HI`

**Description**

Most habit apps cost nothing to ignore. Field studies show that people who stake
their own money change more, but only 11 to 14 percent accept such an offer.
StakeHabit makes it a duel with a friend, so you can also win. A rival helps, too: in a
trial with 602 adults, competition raised activity more than support or teamwork, and
only its effect was still significant after the game ended (Patel et al., 2019).

This is new ground for Stellar. We searched the LumenLoop directory of 728 Stellar
projects and found no app for staking on habits. The three prototypes we found on
GitHub need a web wallet and a person as the referee. StakeHabit needs neither.

What is new: the referee is a contract. Each player signs every day with a Passkey,
and the contract counts the signatures. It accepts a day only from that player and
only while the day is open. It has no owner, and it is also the admin of the
contract that holds the stakes. So no person, no server, and no key of ours can add
or change a result, or hold back a day that is signed on Stellar. You can check this on
the live contract with one command.

Who starts first: pairs who already compete, such as gym partners, running friends,
roommates, and couples. What it can bring to Stellar: people who did not come for
crypto. A duel needs two people, so every player brings another, and a seven-day
duel is 24 contract calls on Stellar.

How it could earn: a small share of the pool, paid by the winner. DietBet has kept
10 to 25% of a pot this way (https://www.mymoneyblog.com/dietbet-review.html). Here
a contract holds and pays the money, so the share can be much lower. Today
StakeHabit takes nothing.

Two friends stake the same amount of XLM or USDC and sign their number every
day. After the last day, a Soroban contract pays the pool to the one with more
successful days. A tie returns both stakes. There is nobody to find and no
claim step.

To see the whole system, open /demo and press start. Two scripted players open
wallets, stake, check in, and get paid in about three minutes. One screen shows
when money leaves a wallet, when Stellar confirms each of the 16 real Testnet
transactions, and how the contracts refuse an early payout and a late signature. You need no wallet
for it.

You can also play yourself in three minutes: open https://stakehabit-app.vercel.app/play, create a wallet with a
Passkey, and press "Play a practice round". You stake 5 test XLM against our
practice opponent, check in on a day that lasts one minute, and receive the payout.
Every step links to its transaction, and your browser can check the score directly
against Stellar. The app works in English and Turkish. There is no extension, no
seed phrase, and no network fee.

From a terminal, `pnpm install && pnpm demo` plays a challenge on Testnet with
new accounts and shows how eleven attempts to break the rules fail, two of them by
our own server. GitHub plays the same challenge on every push, and rebuilds both
contracts from their source to show that they are byte for byte the deployed ones:
https://github.com/chainsmt/stakehabit/actions

Does a duel get more people to start than a deposit? The app asks everybody who
plays a practice round. Of the first 12 people who answered, 11 would start a
duel, 1 a deposit, and nobody neither (30 December 2026, people we invited). The
live count is public: https://stakehabit-app.vercel.app/api/survey

What it uses on Stellar: Soroban, OpenZeppelin smart accounts with Passkeys and
backup Passkeys, sponsored transactions through the OpenZeppelin relayer, and
XLM and USDC through their asset contracts.
