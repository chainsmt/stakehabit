# Architecture

```mermaid
flowchart LR
  A[Browser with Passkey wallet] -->|check-ins, session| B[API]
  A -->|signed calls| B
  B -->|sponsored transactions| R[OpenZeppelin relayer]
  R --> C[StakeHabit contract]
  R -->|days signed by the players| F[Referee contract]
  B -->|asks to count a day| F
  F -->|daily results| C
  C -->|stakes and payouts| T[XLM and USDC contracts]
  C -->|events| B
  B --> D[(PostgreSQL)]
```

| Part | Where | Job |
|---|---|---|
| Stakes contract | `contracts/stakehabit` | Holds the stakes, keeps the score, and pays |
| Referee contract | `contracts/referee` | Counts the days that the players signed |
| API | `apps/api` | Sessions, numbers and notes, sponsorship, closing days, reminders, history |
| Web app | `apps/web` | Landing page, wallet, and challenges |

## One challenge

1. **Create.** The browser makes a random invitation secret. Its hash becomes
   the challenge's id on Stellar, and the secret goes into the link after `#`,
   which browsers do not send to servers. The creator's wallet signs
   `create_challenge`, which deposits the stake.
2. **Join.** The friend's wallet signs `join_challenge` with the secret. The
   first day starts at the next midnight in the creator's time zone.
3. **Check in.** The player's wallet signs `check_in` on the referee contract: the
   day, met or missed, and a salted hash of the number. Then the browser sends
   the number and the salt to the API, which compares them with Stellar before it
   stores them. A day can be signed again until it ends.
4. **Count.** After each day, a job calls `close_day`. The referee passes what both
   players signed to `submit_daily_result`. A day without a signature is missed.
   Both results are recorded or none, and each day is accepted once.
5. **Pay.** When every day is recorded, the job calls `finalize_challenge`.
   Anyone else can call both. After a grace period of one day it works even
   when results are missing.

## Decisions

**The referee is a contract.** The stakes contract accepts results from one
address, its verifier. That used to be a key on our server. Soroban treats the
direct caller of a contract as authorized, so a contract can be the verifier
without any key, and the stakes contract did not have to change. The referee
has no settings. Every call names the stakes contract it is about, so one
deployment serves all of them.

**Nobody is the admin.** The referee is also the admin of the stakes contracts and
has no function that uses the role. The price is that we cannot pause them.

**The score is on Stellar, the numbers are not.** The contract stores met or
missed for each day, and a salted hash of the number. The numbers and notes stay
in the database. The browser makes the salt. Once a day is recorded, both players receive it, so
their browsers can check the page against Stellar (`apps/web/src/lib/score-check.ts`).

**One wallet for each person, opened by a Passkey.** Wallets are OpenZeppelin
smart accounts. Each backup Passkey gets a rule of its own, because two Passkeys
in one rule would both have to sign every transaction.

**A failed payment does not stop the other one.** `pay` tries the transfer and
credits the amount when it fails. The owner can `claim` it later.

**Practice rounds use the real contract.** They run on a second deployment of
the same Wasm, with one-minute days. A key on the server plays the opponent, and signs its days like a person.

**The demo uses the real system too.** `/demo` runs on a third deployment, with
30-second days. The page plays both players with Passkeys that exist only in its
memory. It shows a transaction when Stellar has confirmed it, and money moves on
the screen only then (`apps/web/src/lib/showcase.ts`).

**Jobs run once at a time.** A lease in the database keeps two API instances
from sending the same result twice.

What this protects against, and what it does not, is in
[SECURITY.md](../SECURITY.md).
