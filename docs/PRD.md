# StakeHabit — Product Requirements Document (PRD)

**Product:** StakeHabit  
**Version:** 1.2  
**Document Status:** MVP Scope  
**Platform:** Mobile-first web app (PWA) for the MVP; native iOS and Android in Phase 2  
**Blockchain:** Stellar  
**Smart Contract Platform:** Soroban  
**Supported Assets:** XLM and USDC  
**Wallet Infrastructure:** Passkey smart account (Smart Account Kit, OpenZeppelin contracts)  
**Target Audience:** Web3 users, fitness enthusiasts, and habit-building communities

---

# 1. Product Overview

## 1.1. Product Description

StakeHabit is a blockchain-powered habit tracking application that allows users to set personal goals with friends and stake cryptocurrency to encourage accountability.

Users can create challenges, invite friends, deposit XLM or USDC, and track their daily progress throughout the challenge.

At the end of each challenge, the participant with the highest number of successful days wins the entire reward pool. If both participants achieve the same number of successful days, their original stakes are refunded.

StakeHabit aims to help users build and maintain better habits through financial incentives, social accountability, and transparent blockchain-based reward distribution.

## 1.2. Problem Statement

People frequently set personal goals such as exercising regularly, reading books, or developing productive habits. However, maintaining consistency over time can be difficult.

Traditional habit-tracking applications primarily offer reminders, statistics, and progress visualization. They rarely provide meaningful financial incentives or social accountability mechanisms.

StakeHabit addresses this problem through three core mechanisms:

- **Financial Motivation:** Users stake real digital assets on their goals.
- **Social Accountability:** Users compete directly with friends.
- **Transparent Outcomes:** Stakes and rewards are managed through Stellar Soroban smart contracts.

## 1.3. Product Vision

Build a global Web3 habit-building platform where people do not simply set goals but commit to achieving them through financial accountability and friendly competition.

---

# 2. Target Users

## Persona 1 — Fitness-Oriented User

- Wants to increase daily step counts.
- Enjoys competing with friends.
- Needs additional motivation to maintain fitness routines.

## Persona 2 — Habit Builder

- Wants to read, study, exercise, or develop consistent daily habits.
- Wants to monitor personal progress.
- Enjoys sharing goals and achievements with friends.

## Persona 3 — Web3 User

- Holds digital assets within the Stellar ecosystem.
- Wants to use crypto assets in practical applications.
- Expects a simple and secure wallet experience.

---

# 3. MVP Scope

The primary objective of the MVP is to enable two users to create challenges, deposit stakes, submit daily progress, and receive rewards automatically based on their performance. The MVP runs on Stellar Testnet only.

## 3.1. MVP Features

| Feature | Priority | Scope |
|---|---|---|
| Passkey authentication | P0 | MVP |
| Stellar smart wallet | P0 | MVP |
| XLM staking | P0 | MVP |
| USDC staking | P0 | MVP |
| Challenge creation | P0 | MVP |
| Friend invitations | P0 | MVP |
| Challenge participation | P0 | MVP |
| Daily check-ins | P0 | MVP |
| Manual check-ins (trust-based challenges) | P0 | MVP |
| Verification service and on-chain result submission | P0 | MVP |
| Automatic health data verification | P0 | Phase 2 (requires native apps) |
| Daily progress tracking | P0 | MVP |
| Automatic reward distribution | P0 | MVP |
| Refunds in case of a tie | P0 | MVP |
| Transaction history | P1 | MVP |
| Notifications | P1 | Done as web push, email is Phase 2 |
| User profiles and statistics | P1 | MVP |

## 3.2. Out of Scope for MVP

The following features will not be included in the initial release:

- Native iOS and Android apps, and the Apple Health and Health Connect integrations that depend on them.
- Mainnet deployment.
- Challenges involving three or more participants.
- Public challenge marketplace.
- Tournament and league systems.
- NFT rewards.
- DeFi yield integrations.
- Advanced social networking and following features.
- User-created verification oracles.
- DAO governance.
- Advanced dispute resolution and arbitration systems.

These features may be considered for future releases.

---

# 4. Core User Flows

## 4.1. User Registration and Wallet Creation

When users open the application, they should see an option to continue with a Passkey.

The user flow:

1. The user creates a Passkey.
2. The device performs biometric or PIN-based verification.
3. A smart account contract is deployed on Stellar, with network fees sponsored by the relayer.
4. The backend verifies a Passkey assertion over a server-issued nonce, links the wallet address to the user's profile, and opens a session.
5. The user is redirected to the dashboard.

Technical requirements:

- Use Smart Account Kit (`smart-account-kit`) with the OpenZeppelin smart account contracts. Its predecessor, `passkey-kit`, is a legacy option and must not be used for new wallets.
- Never transmit Passkey private key material to the backend.
- Route fee-sponsored transactions through a server-side relayer proxy. Relayer API credentials stay on the server, and the proxy only relays allowlisted contracts and functions, with rate limits per client address, because a new user has no session yet.
- Do not mark wallet creation as complete until the blockchain transaction is confirmed.
- Passkeys are bound to a domain (the WebAuthn relying party ID). Fix the production domain before onboarding pilot users, because changing it makes existing Passkeys unusable.
- Synced Passkeys (iCloud Keychain, Google Password Manager) cover device migration. Users can also add backup Passkeys and remove lost ones. Each Passkey needs its own context rule: a rule without a policy requires all of its signers, so a second signer in the default rule would lock the wallet. Users must be told that losing every Passkey means losing the wallet.

## 4.2. Challenge Creation

Users can select the **Create Challenge** option from the dashboard.

The challenge creation form must include:

- Challenge name.
- Challenge description.
- Goal category.
- Daily target value.
- Challenge duration.
- Stake amount.
- Stake asset.
- Verification method.
- Friend invitation.

Example:

**Challenge:** 10K Steps Challenge

- Goal: 10,000 steps per day.
- Duration: 10 days.
- Stake: 10 XLM.
- Participants: 2.
- Verification: Manual (automatic in Phase 2).
- Winner: Participant with the highest number of successful days.

The creator's stake is deposited in the same transaction that creates the challenge. The challenge status then becomes `Open`.

The creator shares an invitation link containing a random secret. Only the hash of the secret is stored on-chain, so the opponent does not need a wallet address in advance.

The second participant opens the link, reviews the terms, and joins. Joining deposits the matching stake and activates the challenge in a single transaction, so there is no state in which only part of the flow has happened.

Invitation rules:

- An invitation expires 48 hours after the challenge is created.
- The creator can cancel an `Open` challenge at any time and receives the full stake back.
- After expiry, nobody can join, and anyone can trigger the refund to the creator.

Day 1 begins at the first midnight, in the challenge's fixed UTC offset, after the opponent joins. Both participants therefore always get full days.

## 4.3. Challenge Statuses

| Status | Stored on-chain | Description |
|---|---|---|
| Open | Yes | Creator has deposited; waiting for the second participant. |
| Active | Yes | Both participants have deposited their stakes. |
| Completed | No (derived) | The end time has passed, but settlement has not run yet. |
| Settled | Yes | The outcome is final and the pool has been paid out or credited for claiming. |
| Cancelled | Yes | The challenge was cancelled or expired before activation, and the creator was refunded. |

Allowed transitions: `Open` to `Active`, `Open` to `Cancelled`, and `Active` to `Settled`. All of them are enforced by the smart contract.

A smart contract cannot run on a schedule. `Completed` is therefore computed from the ledger time, and a transaction is always needed to reach `Settled` (see 4.5).

## 4.4. Daily Check-ins

Participants must be able to submit their daily progress while a challenge is active.

Example:

| Day | User A | User B |
|---|---:|---:|
| 1 | 10,500 | 8,000 |
| 2 | 12,000 | 11,000 |
| 3 | 9,000 | 10,500 |
| 4 | 11,000 | 7,000 |
| 5 | 10,200 | 10,000 |

The daily target in this example is 10,000 steps.

A successful day is recorded when the participant meets or exceeds the daily target.

**Critical rules:**

- Each participant can have only one final result per challenge day.
- Users cannot create or change manual check-ins for previous days.
- Users cannot submit check-ins for future days.
- Day windows are fixed 24-hour periods based on the UTC offset stored when the challenge is created. Daylight saving changes during a challenge do not move the windows. The timezone name is kept off-chain for display only.
- A check-in may be updated off-chain while its day is still open. It becomes final when the day closes.
- After the day closes, the verifier submits one result per participant to the contract. On-chain results can never be changed.
- A day without a check-in counts as unsuccessful.
- Repeated submissions must be handled idempotently.

## 4.5. Challenge Finalization

The contract increases a participant's score each time a successful day is recorded. When the challenge ends, finalization compares the two scores.

- Finalization is possible after the end time once every daily result has been submitted, or after a 24-hour grace period, whichever comes first. Results that are still missing after the grace period count as unsuccessful.
- Anyone can call finalization, because the outcome depends only on contract state. The backend runs a scheduled job that calls it, and either participant can call it if the backend is unavailable.
- An active challenge cannot be cancelled. A participant who stops checking in keeps losing days and has no early exit.
- A 0–0 score is a tie, so both stakes are refunded. This also protects users if the verifier is down for the whole challenge.

Example:

- User A: 8 successful days.
- User B: 6 successful days.
- Total pool: 20 XLM.

Result:

- User A receives 20 XLM (their own 10 XLM stake plus 10 XLM from User B).
- User B receives nothing.

Tie example:

- User A: 8 successful days.
- User B: 8 successful days.
- Total pool: 20 XLM.

Result:

- User A receives 10 XLM.
- User B receives 10 XLM.

Reward calculations and transfers must be executed through the Soroban smart contract.

---

# 5. Staking and Token System

## 5.1. Supported Assets

The MVP supports two assets:

- XLM
- USDC

Token contract addresses must be validated against an allowlist.

Mainnet and Testnet token configurations must be maintained separately. Both assets are used through their Stellar Asset Contracts (SAC).

| Asset | Testnet contract | Notes |
|---|---|---|
| XLM | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` | Native asset |
| USDC | `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA` | Issuer `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` |

- Both assets use 7 decimals. Amounts are handled as integers (`i128` on-chain, strings in the API), never as floating-point numbers.
- Smart accounts are contract addresses, so they hold USDC without a trustline.
- The USDC issuer can freeze balances. The payout design in 9.3 accounts for a recipient that cannot receive a transfer.

## 5.2. Staking Rules

- Both participants must deposit equal stake amounts.
- The stake amount is defined when the challenge is created and must be within the per-token minimum and maximum enforced by the contract.
- Deposited assets remain locked in escrow until the challenge is settled or cancelled.
- A challenge cannot become active until both participants have deposited their stakes.
- Stake amounts cannot be changed after the challenge is created.
- The reward pool consists of both participants' stakes.
- In case of a tie, each participant receives their original stake back.

## 5.3. Platform Fees

No platform commission will be charged in the MVP.

If platform fees are introduced in future versions:

- The fee percentage must be clearly disclosed.
- Users must see the net reward amount before confirming transactions.
- Fee calculations must be enforced by the smart contract.
- Administrators must not be able to arbitrarily modify user stakes.

---

# 6. Data Verification System

Reliable daily progress verification is one of the most critical components of StakeHabit.

A blockchain cannot independently determine whether a user actually walked, exercised, or read a book. Therefore, the application requires an external data source for verification.

## 6.1. Automatic Verification (Phase 2)

For fitness-related challenges, the native applications will integrate with:

- Apple Health.
- Android Health Connect.

Both are on-device data stores that a backend or a web page cannot query. The native app must read the data with the user's permission and send the daily total to the backend. This is why automatic verification depends on native apps and is not part of the web MVP.

Requirements:

- Read only the data type and day the challenge needs.
- Exclude samples that the user entered manually in the health app, where the platform exposes that information.
- Use App Attest (iOS) and Play Integrity (Android) to check that requests come from a genuine app. This reduces spoofing but does not eliminate it.
- Never store raw health data on-chain.

The MVP verification service must expose a source interface (`manual`, later `apple_health` and `health_connect`), so new sources do not require contract changes.

## 6.2. Manual Verification

Manual check-ins are self-reported and cannot be proven. They must not be presented as equally trustworthy as automatically verified data, and every record must be labeled with its source.

MVP policy:

- Manual verification is only for trust-based challenges between people who know each other.
- Both participants see and accept this before depositing: the creator when creating, the opponent when joining.
- The opponent can see every check-in, with an optional note, but cannot approve or reject it. An approval step would let a participant win the pool by rejecting honest check-ins.
- Trust-based challenges have a low maximum stake.
- The verification method is fixed when the challenge is created.

## 6.3. Verification Service

The backend operates as the verification service. Its responsibilities are:

1. Receiving check-ins from the client and validating the challenge, participant, and day.
2. Closing each day at its deadline and calculating whether the daily target was achieved.
3. Preventing duplicate records.
4. Generating a proof hash with a random salt. Without a salt, small values such as step counts could be recovered from the hash by brute force.
5. Submitting the result for both participants to the contract, with retries.
6. Giving both players the salts of recorded days, so that their browsers can compare the numbers with Stellar.

The contract stores one authorized verifier address and calls `require_auth()` on it. Soroban authorization already binds each signature to the contract, function, arguments, and a single-use nonce. No custom signature scheme is needed. In addition, the contract rejects a second result for the same challenge, participant, and day.

The verifier key is stored only on the server, separate from the relayer and admin keys.

---

# 7. Application Screens

## 7.1. Onboarding

- App in English and Turkish. Push messages follow the language of the device. Legal pages are in English only.
- Landing page in both languages: an example score that visitors can change, a recorded practice round, what each ending pays, its transactions, and what people have to trust.
- Start page: create a new wallet with a Passkey.
- Sign in with an existing Passkey.
- Links to Terms of Service and Privacy Policy.

## 7.2. Dashboard

The dashboard must display:

- Number of active challenges.
- Total staked balance.
- Daily progress.
- Upcoming challenge deadlines.
- Total rewards earned.
- Create Challenge button.

## 7.3. Challenge Creation Screen

Fields:

- Challenge name.
- Description.
- Goal category.
- Daily target.
- Duration: 1–30 days.
- Stake amount.
- Asset selection: XLM / USDC.
- Verification method.
- Friend invitation.

## 7.4. Challenge Details Screen

The screen must display:

- Challenge name.
- Participants.
- Start and end dates.
- Remaining time.
- Stake amount.
- Total reward pool.
- Successful day counts for both participants.
- Daily check-in history.
- Daily progress chart.
- Challenge status.

## 7.5. Check-in Screen

- Daily target.
- Current progress.
- Remaining amount.
- Data source.
- Check-in status.
- Successful day indicator.

## 7.6. Wallet Screen

- Stellar wallet address.
- XLM balance.
- USDC balance.
- Currently escrowed amount.
- Earned rewards.
- Transaction history.

---

# 8. Technical Architecture

## 8.1. Technology Stack

| Layer | Technology |
|---|---|
| Web (MVP) | Next.js, mobile-first PWA |
| Mobile (Phase 2) | React Native + Expo |
| Backend | NestJS |
| Language | TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Blockchain | Stellar |
| Smart Contracts | Rust + Soroban SDK |
| Wallet | Smart Account Kit + OpenZeppelin smart account contracts |
| Fee sponsorship | OpenZeppelin Relayer (Channels) behind a server-side proxy |
| Chain access | Stellar RPC |
| Health Integrations (Phase 2) | Apple Health / Health Connect |
| Hosting | One Vercel project for the web app and API, with Neon PostgreSQL |
| Notifications | Web push from the API |

## 8.2. Monorepo Structure

```text
stakehabit/
├── apps/
│   ├── mobile/          # Phase 2
│   ├── web/
│   └── api/
├── contracts/
│   └── stakehabit/
├── infrastructure/
└── docs/
```

Shared packages are added when a second client, such as the mobile app, needs the same code.

## 8.3. Backend Modules

- Auth: Passkey sessions
- Users: profile and account closure
- Relay: fee sponsorship policy
- Challenges: drafts, invitations, and the copy of the contract state
- Check-ins
- Verification: results, settlement, and expired invitations
- History: event indexing, transactions, and held payouts
- Jobs: starts the verification and history jobs, one run at a time
- Stellar: contract access
- Notifications
- Health integration (Phase 2)

## 8.4. API Requirements

Users sign every action that moves their funds, in the client. The backend never deposits, joins, or creates a challenge on a user's behalf. The client builds and signs the contract call, sends it through the relay endpoint, and the backend updates its records by reading the challenge from the contract.

### Authentication

- POST /auth/challenge (issue a single-use nonce)
- POST /auth/verify (verify the Passkey assertion and open a session)
- POST /auth/logout
- GET /auth/me

### Wallet

- POST /relay (submit a signed, allowlisted transaction with sponsored fees)
- GET /wallet/me/transactions (stakes, refunds, and winnings)
- GET /wallet/me/claimable (payouts that could not be delivered)

The web app reads balances directly from Stellar RPC.

### Profile

- PATCH /users/me (change the name)
- DELETE /users/me (close the account, see section 11)

Statistics are computed in the web app from the user's challenges.

### Challenge

- POST /challenges (save off-chain details as a draft and return the terms hash)
- GET /challenges
- GET /challenges/:id (includes both participants' check-ins and results)
- GET /invites/:id (preview the terms before joining)

### Check-ins

- PUT /challenges/:id/checkins/today (create or update today's check-in; idempotent)

### Internal jobs

On a server, the jobs run every 10 seconds. Serverless hosting has no long-running process, so there they start at GET /jobs/run, which requires a secret token. A scheduler calls it four times a day, and every API request triggers it as well.

- Close finished days and submit results.
- Finalize completed challenges and refund expired invitations.
- Index contract events into the database. Stellar RPC keeps events only for a limited time, so the database is the source for transaction history.

All endpoints except authentication and the invitation preview require a session. Users can only read challenges they participate in.

---

# 9. Soroban Smart Contract Requirements

The smart contract is responsible for securely managing stakes and distributing rewards.

## 9.1. Core Functions

| Function | Caller | Purpose |
|---|---|---|
| `__constructor` | Deployer | Set admin, verifier, tokens with stake limits, and timing settings atomically at deployment |
| `create_challenge` | Creator | Create the challenge and deposit the creator's stake |
| `join_challenge` | Opponent | Check the invitation secret, deposit the matching stake, activate |
| `cancel_challenge` | Creator; anyone after expiry | Refund the creator while the challenge is `Open` |
| `submit_daily_result` | Verifier | Record one participant's result for one closed day |
| `finalize_challenge` | Anyone | Determine the outcome and pay out |
| `claim` | Anyone, paid only to the credited address | Retry a payout whose transfer failed |
| `set_verifier`, `set_token`, `pause`, `unpause` | Admin | Administration |
| `get_challenge`, `get_result`, `get_claimable` | Anyone | Read-only access |

A constructor is used instead of a separate `initialize()` call, which could be front-run. The contract has no upgrade function in the MVP, and no admin function can move escrowed funds.

## 9.2. Challenge Data Model

Challenge:

- creator
- opponent (empty until joined)
- token
- stake_amount
- daily_target
- duration_days
- verification_method
- utc_offset_seconds
- terms_hash (hash of the off-chain title, description, and category)
- invite_hash (also identifies the challenge)
- join_deadline
- start_timestamp (set on join)
- end_timestamp (set on join)
- creator_score
- opponent_score
- results_submitted
- status

The invitation hash is the challenge ID. A shared counter would make concurrent creations compete for the same storage entry and fail.

Daily results are stored under `(challenge_id, participant, day_index)`. Failed payouts are stored under `(recipient, token)`.

Timing settings (day length, invitation period, and grace period) are constructor parameters. Production values are 24 hours, 48 hours, and 24 hours. A separate Testnet demo deployment uses day lengths of a few minutes, so that a full challenge can be tested end to end in one session. They cannot be changed after deployment.

## 9.3. Business Rules

- Only allowlisted tokens are accepted, and only within their stake limits. Removing a token blocks new challenges but does not affect existing ones.
- Each challenge is limited to two different participants.
- Both participants must deposit equal amounts.
- A challenge starts only after both stakes are deposited.
- Only one result per participant per day is accepted, only after that day closes, and only until the grace period ends.
- Daily results can only be submitted by the authorized verifier.
- Settlement cannot occur before the conditions in 4.5 are met, and can occur only once.
- The winner receives the entire reward pool. In case of a tie, both participants receive their original stakes back.
- If a payout transfer fails, for example because the issuer froze the recipient, the amount is credited to that recipient and can be claimed later. One blocked recipient must not prevent the other from being paid. Transaction simulation underestimates the write limit when a transfer is rolled back, so the backend raises the limit of every settlement and refund. Clients that only use the simulated limits cannot settle a challenge with a blocked recipient.
- Pausing blocks only new challenges and joins. Results, settlement, cancellation, and claims must keep working, so a pause can never lock user funds.
- Every state change emits an event.

## 9.4. Security Requirements

- `require_auth()` on every privileged or fund-moving action.
- State is updated before external token calls.
- Checked arithmetic and input validation on all public functions.
- Token allowlist and stake limits.
- Escrow invariant: for each token, the contract balance is never lower than all unsettled stakes plus all claimable amounts. This must be covered by tests.
- Storage lifetime: challenge data uses persistent storage with its TTL extended beyond the end of the challenge and grace period. The global configuration is extended on use.
- Separate admin and verifier keys. Before Mainnet, the admin must be a multisig account, and verifier changes must be subject to a timelock.
- An independent security audit is required before Mainnet. It is not required for the Testnet MVP.

---

# 10. Database Schema

The contract is the source of truth for stakes, scores, and settlement. The database stores off-chain details and an indexed copy of on-chain state. Token amounts are stored as `NUMERIC(39,0)` in the smallest unit.

## users

- id
- name
- created_at
- updated_at

## wallets

- id
- user_id
- contract_address (unique)
- credential_id (unique)
- public_key
- created_at

## challenges

- id
- contract_address
- title
- description
- category
- creator_id
- daily_target
- target_unit
- duration_days
- stake_amount
- token_address
- verification_method
- timezone
- utc_offset_seconds
- terms_hash
- invite_hash (unique, identifies the challenge in the contract)
- join_deadline
- start_at
- end_at
- status
- created_at

The invitation secret itself is never stored on the backend. It stays in the link, after the `#` character.

## challenge_participants

- id
- challenge_id
- user_id
- role (creator or opponent)
- successful_days
- joined_at

Unique constraints: `(challenge_id, user_id)` and `(challenge_id, role)`

## daily_checkins

- id
- challenge_id
- user_id
- day_index
- measured_value
- note
- source
- success
- proof_salt
- proof_hash (set when the day closes, the row is final then)
- submitted_at (set once the contract has the result)
- result_tx_hash
- updated_at

Unique constraint: `(challenge_id, user_id, day_index)`

This constraint prevents a participant from having multiple check-ins for the same challenge day. Updates during an open day change the existing row.

## chain_events

- id (event ID from Stellar RPC, contains the ledger)
- contract_address
- type
- invite_hash
- tx_hash
- occurred_at
- payload

Settlements have no table of their own: the `challenge_settled` event holds the winner, the pool, and the transaction.

## relay_requests

- id
- name (contract function or `deploy_wallet`)
- succeeded
- created_at

Used only for the metrics in section 12. It holds no personal data.

---

# 11. Security, Privacy, and Trust Assumptions

Since StakeHabit manages real digital assets, security is a fundamental product requirement.

## Wallet Security

- Use Passkey-based smart wallets.
- Never store private key material on the backend.
- Keep relayer secrets exclusively on the server.
- Require a backup Passkey before Mainnet (see 4.1). On Testnet it is optional.
- Smart Account Kit has not been independently audited. This is acceptable on Testnet and must be reassessed before Mainnet.

## Blockchain Security

- Stakes must be protected through escrow.
- Only allowlisted tokens can be accepted.
- Settlement must be atomic: the outcome and every payout or claimable credit are recorded in one transaction.
- Unauthorized settlement must be prevented.
- The smart contract must undergo an independent security audit before Mainnet deployment.

## Data Privacy

- Raw health data must never be written on-chain.
- Only necessary verification results and proof hashes should be recorded.
- Access to health data must require explicit user consent.
- User data must be stored securely.
- Users can close their account in Profile when they have no open or active challenge. This erases the name, check-in values, notes, proof salts, sessions, and Passkey data. Finished challenges stay visible to the other participant without a name. Records on Stellar cannot be deleted.

## Centralized Verification Risk

In the MVP, the backend verifier will have authorization to submit results.

Therefore, verification is not decentralized. A compromised verifier could decide who wins a challenge, but it could not send funds to anyone other than the two participants.

This trust assumption must be clearly communicated to users and documented.

## Legal and Store Compliance

Staking money on the outcome of a competition may be regulated as gambling or a prize contest, depending on the country, and app stores apply their own rules to such apps. Before Mainnet or any store release, the product needs a legal review covering permitted countries, age limits, and identity checks. The Testnet MVP uses only assets without monetary value.

---

# 12. Product Metrics and Success Criteria

The MVP will be evaluated using the following metrics:

| Metric | Purpose |
|---|---|
| Wallet creation rate | Percentage of users who successfully create a wallet |
| Challenge creation rate | Percentage of users who create challenges |
| Challenge activation rate | Percentage of challenges activated after both deposits |
| Challenge completion rate | Percentage of challenges completed |
| Daily check-in rate | Consistency of daily participation |
| Repeat challenge rate | Percentage of users creating additional challenges |
| Settlement success rate | Successful reward and refund transactions |
| Verification failure rate | Percentage of failed verification attempts |

`infrastructure/metrics.sql` computes these metrics from the database.

## MVP Success Targets

Initial pilot targets:

- Wallet creation success rate: 95% or higher.
- Challenge activation rate: 60% or higher.
- Settlement success rate: 99% or higher.
- Successful duplicate check-ins: 0.
- Unauthorized stake transfers: 0.
- Critical security vulnerabilities: 0.

These are initial targets to validate during the pilot, not claims about existing product performance.

---

# 13. Risks and Mitigation

| Risk | Mitigation |
|---|---|
| Fake manual check-ins | Trust-based challenges only, explicit consent, low stake limit, source labels; automatic verification in Phase 2 |
| Spoofed health data | Exclude manual samples, app attestation |
| Gambling or prize contest regulation | Testnet only until legal review is complete |
| Testnet reset deletes contracts and wallets | Scripted redeployment and per-deployment configuration |
| Health data synchronization failures | Retry mechanisms and error handling |
| Lost Passkeys | Synced Passkeys and backup Passkeys, required before Mainnet |
| Verifier downtime | Retries, monitoring, 24-hour grace period, refund on a 0–0 tie |
| Failed blockchain transactions | Transaction confirmation and idempotent operations |
| Incorrect token addresses | Token allowlist and network-specific configuration |
| Timezone inconsistencies | Fixed challenge-specific UTC offset |
| Smart contract vulnerabilities | Independent audit and Testnet testing |
| User disputes | Transparent verification rules and support procedures |

---

# 14. Development Roadmap

## Phase 1 — Testnet MVP

Build in this order, because each step depends on the previous one:

1. **Smart contract:** all functions in 9.1, with unit tests, then deployment to Testnet in production and demo timing.
2. **Wallet:** Passkey wallet creation, sign-in, balances, and the relayer proxy.
3. **Core flow in the web app:** create, invite, join, and challenge details.
4. **Backend:** authentication, challenges, check-ins, verifier job, settlement job, and event indexing.
5. **Remaining screens:** dashboard, check-in, wallet, transaction history, and statistics.
6. **End-to-end test:** two users complete a full challenge on the demo deployment, covering a win, a tie, and an expired invitation.

## Phase 2 — Native Apps and Automatic Verification

- React Native + Expo applications.
- Apple Health and Android Health Connect integrations.
- App attestation.
- Push notifications in the mobile app. The web app has web push already.

## Phase 3 — Mainnet Readiness

- Independent security audit.
- Legal review.
- Recovery signer, multisig admin, and verifier timelock.
- Mainnet deployment.

---

# 15. MVP Acceptance Criteria

The Testnet MVP will not be considered complete until the following requirements are satisfied. Checked items are covered by contract tests or by the end-to-end tests on Testnet.

### User & Wallet

- [x] Users can register using Passkeys.
- [x] Users can reconnect to their existing wallets.
- [x] Users can sign transactions using their Stellar wallets.
- [x] Users can view their XLM and USDC balances.
- [ ] Registration and sign-in work with Touch ID, Face ID, and Android on real devices. Automated tests use a virtual Passkey.

### Challenges

- [x] Users can create challenges lasting between 1 and 30 days.
- [x] Users can invite friends.
- [x] Invited users can join challenges.
- [x] Challenges cannot start until both participants deposit their stakes.
- [x] Each challenge is limited to two participants.
- [x] The creator can cancel an open challenge and is refunded in full.
- [x] Expired invitations cannot be joined and can be refunded.

### Check-ins

- [x] Users can view their daily targets.
- [x] Users can submit check-ins only for valid challenge days.
- [x] Duplicate daily submissions are prevented.
- [x] Manual backdated submissions are prohibited.
- [x] Results are recorded on-chain only after the day closes, and cannot be changed.
- [x] Manual records are labeled as self-reported.

### Settlement

- [x] The participant with more successful days receives the entire reward pool.
- [x] Both participants receive their original stakes in case of a tie.
- [x] Reward transactions are confirmed on the blockchain.
- [x] Failed transactions cannot result in an incorrect settlement state.
- [x] A participant can finalize a completed challenge without the backend.
- [x] A blocked recipient does not prevent the other participant from being paid.

### Security

- [x] Unauthorized users cannot withdraw stakes.
- [x] Unauthorized verifiers cannot submit results.
- [x] Replay attacks are prevented.
- [x] Token allowlisting is implemented.
- [x] Pausing the contract does not lock existing stakes.
- [x] The escrow invariant in 9.4 is covered by tests.

### Mainnet Gate (not part of the MVP)

- [ ] Independent security audit completed.
- [ ] Legal review completed.
- [ ] Recovery signer, multisig admin, and verifier timelock in place.

---

# 16. Product Decisions & Open Questions

The following decisions define the current MVP scope:

| Topic | Decision |
|---|---|
| Participants | 2 users |
| Challenge duration | 1–30 days |
| Stake assets | XLM + USDC |
| MVP platform | Mobile-first web app |
| Data verification | Manual (trust-based) in the MVP; automatic in Phase 2 |
| Winner determination | Number of successful days |
| Tie handling | Refund original stakes |
| Challenge activation | After both deposits; day 1 starts at the next midnight |
| Invitation expiry | 48 hours, then refundable |
| Leaving an active challenge | Not possible; missed days count as unsuccessful |
| Verifier downtime | 24-hour grace period, then missing results count as unsuccessful |
| Manual check-in approval | None; the opponent can view but not veto |
| Daily records | One final record per user per day |
| Backdated records | Prohibited |
| Wallet | Passkey smart account (Smart Account Kit) |
| Blockchain | Stellar (Soroban) |
| Initial network | Stellar Testnet |
| Platform commission | None in MVP |
| Stake limits | 1–100 XLM and 1–20 USDC |
| Pilot domain | `stakehabit-app.vercel.app`; moving to another domain requires new wallets |

### Open Product Questions

1. Will the platform introduce a commission on reward pools in future versions?

---

# 17. Conclusion

StakeHabit's core value proposition is simple:

**Set a goal with a friend. Stake your assets. Prove your daily progress. The person who performs better wins the reward.**

The MVP should prioritize three essential experiences instead of focusing on complex social features or extensive DeFi integrations:

1. A simple and secure Stellar wallet experience powered by Passkeys.
2. A reliable and transparent two-person challenge system.
3. Secure staking and reward distribution through Soroban smart contracts.

Once these three components are successfully implemented, StakeHabit will have the technical and product foundation needed to evolve into a broader habit-building and social competition platform.