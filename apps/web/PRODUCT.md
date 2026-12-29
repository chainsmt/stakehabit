# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Two friends who already compete, or keep promising each other to start a habit. They mostly use a phone, once a day, for under a minute. Judges of Stellar Hacks: Full Orbit are the first outside audience: they have a few minutes, are usually on a laptop, and want proof. (Inferred from README.md and docs/PRD.md.)

## Product Purpose
StakeHabit turns a daily habit into a duel with one friend. Both stake the same amount, both report a number every day, and after the last day a contract pays both stakes to the one with more successful days. Success means that a visitor plays a practice round, then sends a link to a friend.

## Positioning
You can win your friend's stake, and not only lose your own. Nobody has to hold the money, act as referee, or claim the payout.

## Operating Context
Challenges last 1 to 30 days with stakes of 1 to 100 XLM or 1 to 20 USDC. A practice round takes about four minutes, alone, against a scripted opponent. The invited friend usually sees the product first through a link in a chat.

## Capabilities and Constraints
- Passkey wallets, sponsored fees, backup Passkeys, reminders, rematches, and a public record of every transaction.
- Stellar Testnet only. Stakes have no real value, and the contract has not been audited.
- Check-ins are self-reported and not verified. The app must say so before anyone stakes.
- Everything is in English and Turkish, except the legal pages and push messages, which are in English. Put both texts next to each other with `t(en, tr)` from `src/lib/language.ts`.
- Terms: challenge, stake, pool, check-in, practice round, tie.

## Brand Commitments
The name StakeHabit and the line "Keep the habit or pay your friend". Everything visual may change, including the logo (the user asked for that on 29 December 2026). The finish must be at least as professional as https://mergen-pi.vercel.app, without looking like it.

## Evidence on Hand
- A practice round on the live site, with four transactions (README.md).
- `pnpm demo`, which has the contract refuse eight attempts to break the rules.
- A screen recording of the app (public/practice-round.mp4).
- Absent, and not to be invented: users, testimonials, press, audits, Mainnet activity.

## Product Principles
- Show who is ahead before anything else.
- Say what is not verified as plainly as what is.
- Every step of the money links to its transaction.
- A daily check-in takes seconds.

## Accessibility & Inclusion
WCAG 2.2 AA contrast, full keyboard use, reduced motion, and no meaning by color alone.
