# Architecture

```mermaid
flowchart LR
  A[Browser with Passkey wallet] -->|check-ins, session| B[API]
  A -->|signed calls| B
  B -->|sponsored transactions| R[OpenZeppelin relayer]
  R --> C[StakeHabit contract]
  B -->|daily results, signed by the verifier| C
  C -->|stakes and payouts| T[XLM and USDC contracts]
  C -->|events| B
  B --> D[(PostgreSQL)]
```

| Part | Where | Job |
|---|---|---|
| Contract | `contracts/stakehabit` | Holds the stakes, keeps the score, and pays |
| API | `apps/api` | Sessions, check-ins, daily results, sponsorship, reminders, history |
| Web app | `apps/web` | Landing page, wallet, and challenges |

## One challenge

1. **Create.** The browser makes a random invitation secret. Its hash becomes
   the challenge's id on Stellar, and the secret goes into the link after `#`,
   which browsers do not send to servers. The creator's wallet signs
   `create_challenge`, which deposits the stake.
2. **Join.** The friend's wallet signs `join_challenge` with the secret. The
   first day starts at the next midnight in the creator's time zone.
3. **Check in.** Players send their numbers to the API, which stores them. A day
   can be changed until it ends.
4. **Record.** After each day, a job signs `submit_daily_result` for both
   players. The contract accepts each day once.
5. **Pay.** When every day is recorded, the job calls `finalize_challenge`.
   Anyone else can call it too. After a grace period of one day it works even
   when results are missing.

## Decisions

**The score is on Stellar, the numbers are not.** The contract stores met or
missed for each day, and a salted hash of the number. The numbers and notes stay
in the database. Once a day is recorded, both players receive its salt, so their
browsers can check the page against Stellar (`apps/web/src/lib/score-check.ts`).

**One wallet for each person, opened by a Passkey.** Wallets are OpenZeppelin
smart accounts. Each backup Passkey gets a rule of its own, because two Passkeys
in one rule would both have to sign every transaction.

**A failed payment does not stop the other one.** `pay` tries the transfer and
credits the amount when it fails. The owner can `claim` it later.

**Practice rounds use the real contract.** They run on a second deployment of
the same Wasm, with one-minute days. A key on the server plays the opponent.

**The demo uses the real system too.** `/demo` runs on a third deployment, with
20-second days. The page plays both players with Passkeys that exist only in its
memory. It shows a transaction when Stellar has confirmed it, and money moves on
the screen only then (`apps/web/src/lib/showcase.ts`).

**Jobs run once at a time.** A lease in the database keeps two API instances
from sending the same result twice.

What this protects against, and what it does not, is in
[SECURITY.md](../SECURITY.md).
