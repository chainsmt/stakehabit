# StakeHabit — Product Requirements Document (PRD)

**Product:** StakeHabit  
**Version:** 1.0  
**Document Status:** MVP Scope  
**Platform:** iOS, Android (Mobile-First)  
**Blockchain:** Stellar  
**Smart Contract Platform:** Soroban  
**Supported Assets:** XLM and USDC  
**Wallet Infrastructure:** Stellar Passkey Smart Wallet  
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

The primary objective of the MVP is to enable two users to create challenges, deposit stakes, submit daily progress, and receive rewards automatically based on their performance.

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
| Automatic data verification | P0 | MVP |
| Manual check-ins | P0 | MVP |
| Daily progress tracking | P0 | MVP |
| Automatic reward distribution | P0 | MVP |
| Refunds in case of a tie | P0 | MVP |
| Transaction history | P1 | MVP |
| Notifications | P1 | MVP |
| User profiles and statistics | P1 | MVP |

## 3.2. Out of Scope for MVP

The following features will not be included in the initial release:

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
3. A Stellar smart wallet is created.
4. The wallet address is linked to the user's application profile.
5. The user is redirected to the dashboard.

Technical requirements:

- Use Stellar Passkey Kit.
- Use a Soroban-based smart wallet.
- Never transmit Passkey private key material to the backend.
- Keep relayer API credentials exclusively on the server.
- Do not mark wallet creation as complete until the blockchain transaction is confirmed.
- Design a secure account recovery and device migration process.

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
- Verification: Automatic.
- Winner: Participant with the highest number of successful days.

Once created, the challenge status becomes `Open`.

The second participant accepts the invitation and deposits the required stake.

The challenge becomes `Active` only after both participants' deposits are confirmed.

## 4.3. Challenge Statuses

| Status | Description |
|---|---|
| Open | Challenge created; waiting for the second participant. |
| Active | Both participants have deposited their stakes. |
| Completed | Challenge duration has ended. |
| Settled | Reward distribution or refunds have been completed. |
| Cancelled | Challenge has been validly cancelled. |

All status transitions must be validated by the smart contract.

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
- Users cannot create new manual check-ins for previous days.
- Users cannot submit check-ins for future days.
- Daily time windows must follow the timezone defined when the challenge is created.
- Once a daily record is finalized, the user cannot submit another record for the same day.
- Automatic data synchronization may update a result while the relevant day is still open, but finalized results cannot be changed after the day closes.
- Repeated submissions must be handled idempotently.

## 4.5. Challenge Finalization

When the challenge ends, the system calculates each participant's total number of successful days.

Example:

- User A: 8 successful days.
- User B: 6 successful days.
- Total stake: 20 XLM.

Result:

- User A receives 20 XLM.
- User B receives no reward.

Tie example:

- User A: 8 successful days.
- User B: 8 successful days.
- Total stake: 20 XLM.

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

Mainnet and Testnet token configurations must be maintained separately.

## 5.2. Staking Rules

- Both participants must deposit equal stake amounts.
- The stake amount is defined when the challenge is created.
- Deposited assets remain locked in escrow until the challenge is completed.
- A challenge cannot become active until both participants have deposited their stakes.
- Stake amounts cannot be changed after the challenge starts.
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

## 6.1. Automatic Verification

For fitness-related challenges, the application will evaluate integrations with:

- Apple Health.
- Android Health Connect.

Example:

A user creates a challenge with a daily target of 10,000 steps.

The application retrieves the relevant day's step data from the connected health platform.

The backend validates the data and generates a verification result.

An authorized verifier signs and submits the result to the Soroban smart contract.

Raw health data must never be stored on-chain.

## 6.2. Manual Verification

Users may also submit manual check-ins.

However, manually submitted records must not be treated as equally trustworthy as automatically verified data.

Manual records must be explicitly labeled by their verification source.

MVP verification policy:

- Automatic verification should be preferred for challenges involving real assets.
- Manual verification may be supported for trust-based challenges.
- The verification method must be clearly defined when the challenge is created.
- The verification method cannot be changed after the challenge starts.

## 6.3. Verification Service

The backend will operate as the verification service.

Its responsibilities include:

1. Retrieving data from connected health platforms.
2. Validating the relevant challenge and day.
3. Calculating whether the daily target has been achieved.
4. Preventing duplicate records.
5. Generating the verification result and required proof hash.
6. Signing and submitting the result to the blockchain.

The Soroban contract must only accept results submitted by authorized verifiers.

Verifier signatures must be bound to the challenge ID, user address, day index, and result to prevent replay attacks.

---

# 7. Application Screens

## 7.1. Onboarding

- Logo and short product description.
- Continue with Passkey.
- Create a new wallet.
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
| Mobile | React Native + Expo |
| Web | Next.js |
| Backend | NestJS |
| Language | TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Blockchain | Stellar |
| Smart Contracts | Rust + Soroban SDK |
| Wallet | Stellar Passkey Kit |
| Health Integrations | Apple Health / Health Connect |
| Hosting | Cloud infrastructure |
| Notifications | Push notification service |

## 8.2. Monorepo Structure

```text
stakehabit/
├── apps/
│   ├── mobile/
│   ├── web/
│   └── api/
├── contracts/
│   └── stakehabit/
├── packages/
│   ├── wallet/
│   ├── stellar/
│   ├── shared-types/
│   └── validation/
├── infrastructure/
└── docs/
```

## 8.3. Backend Modules

- Auth Module
- Wallet Module
- User Module
- Challenge Module
- Participant Module
- Check-in Module
- Health Integration Module
- Verification Module
- Settlement Module
- Notification Module
- Blockchain Module

## 8.4. API Requirements

### Authentication

- POST /auth/session
- POST /auth/logout
- GET /auth/me

### Wallet

- POST /wallet/create
- POST /wallet/deploy
- GET /wallet/:userId
- GET /wallet/:userId/balance
- GET /wallet/:userId/transactions

### Challenge

- POST /challenges
- GET /challenges
- GET /challenges/:id
- POST /challenges/:id/invite
- POST /challenges/:id/join
- POST /challenges/:id/deposit
- GET /challenges/:id/progress

### Check-ins

- POST /checkins/manual
- POST /checkins/sync
- GET /checkins/:challengeId
- GET /checkins/:challengeId/:day

### Verification

- POST /verification/submit
- GET /verification/:challengeId/:userId

### Settlement

- POST /challenges/:id/finalize
- GET /challenges/:id/settlement

These endpoints represent the logical API design. Authentication, authorization, and idempotency requirements must be enforced wherever applicable.

---

# 9. Soroban Smart Contract Requirements

The smart contract is responsible for securely managing stakes and distributing rewards.

## 9.1. Core Functions

- initialize()
- create_challenge()
- join_challenge()
- deposit_stake()
- submit_daily_result()
- finalize_challenge()
- claim_reward()
- refund_stake()
- set_verifier()
- pause()
- unpause()

## 9.2. Challenge Data Model

Challenge:

- id
- creator
- opponent
- token_address
- stake_amount
- daily_target
- duration_days
- start_timestamp
- end_timestamp
- creator_score
- opponent_score
- status
- verification_method
- timezone_identifier

## 9.3. Business Rules

- Only allowlisted tokens are accepted.
- Each challenge is limited to two participants.
- Both participants must deposit equal amounts.
- A challenge starts only after both stakes are deposited.
- Only one result per participant per day is accepted.
- Daily results can only be submitted by an authorized verifier.
- Invalid or repeated signatures must be rejected.
- Settlement cannot occur before the challenge is completed.
- The winner receives the entire reward pool.
- In case of a tie, both participants receive their original stakes back.
- If a transfer fails, the settlement must not be marked as completed.
- Administrative permissions must be restricted.

## 9.4. Security Requirements

- Reentrancy and unauthorized-call protections.
- Replay protection.
- Verifier authorization.
- Token allowlist.
- Escrow accounting.
- Pause mechanism.
- Settlement and refund validation.
- Restricted administrative functions.
- Smart contract security audit.

---

# 10. Database Schema

## users

- id
- username
- email
- wallet_address
- created_at
- updated_at

## wallets

- id
- user_id
- contract_address
- network
- deployment_tx_hash
- created_at

## challenges

- id
- title
- description
- creator_id
- opponent_id
- daily_target
- duration_days
- stake_amount
- token_address
- verification_method
- timezone
- start_at
- end_at
- status
- contract_challenge_id
- created_at

## challenge_participants

- id
- challenge_id
- user_id
- stake_amount
- deposit_tx_hash
- successful_days
- joined_at

## daily_checkins

- id
- challenge_id
- user_id
- day_index
- measured_value
- target_value
- source
- verification_status
- proof_hash
- submitted_at

Unique constraint:

`(challenge_id, user_id, day_index)`

This constraint prevents a participant from creating multiple check-ins for the same challenge day.

## settlements

- id
- challenge_id
- winner_id
- total_pool
- token_address
- transaction_hash
- settlement_status
- settled_at

---

# 11. Security, Privacy, and Trust Assumptions

Since StakeHabit manages real digital assets, security is a fundamental product requirement.

## Wallet Security

- Use Passkey-based smart wallets.
- Never store private key material on the backend.
- Keep relayer secrets exclusively on the server.
- Design secure wallet recovery and Passkey loss scenarios.

## Blockchain Security

- Stakes must be protected through escrow.
- Only allowlisted tokens can be accepted.
- Reward distribution must be atomic.
- Unauthorized settlement must be prevented.
- The smart contract must undergo an independent security audit before Mainnet deployment.

## Data Privacy

- Raw health data must never be written on-chain.
- Only necessary verification results and proof hashes should be recorded.
- Access to health data must require explicit user consent.
- User data must be stored securely.
- Data deletion and account closure processes must be defined.

## Centralized Verification Risk

In the MVP, the backend verifier will have authorization to submit results.

Therefore, health data verification will not be fully decentralized.

This trust assumption must be clearly communicated to users and documented.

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
| Fake manual check-ins | Prioritize automatic verification and distinguish record sources |
| Health data synchronization failures | Retry mechanisms and error handling |
| Lost Passkeys | Secure account recovery process |
| Verifier downtime | Retry mechanisms and operational monitoring |
| Failed blockchain transactions | Transaction confirmation and idempotent operations |
| Incorrect token addresses | Token allowlist and network-specific configuration |
| Timezone inconsistencies | Fixed challenge-specific timezone |
| Smart contract vulnerabilities | Independent audit and Testnet testing |
| User disputes | Transparent verification rules and support procedures |

---

# 14. Development Roadmap

## Phase 1 — Wallet & Authentication

- Passkey integration.
- Stellar smart wallet creation.
- Testnet connection.
- Wallet address and user profile management.
- Transaction signing.

## Phase 2 — Smart Contract

- Challenge creation.
- Participant joining.
- XLM and USDC escrow.
- Daily result submission.
- Winner determination.
- Reward distribution and refunds.

## Phase 3 — Backend

- User management.
- Challenge API.
- Check-in API.
- Verification service.
- Settlement service.
- Database implementation.

## Phase 4 — Health Integration

- Apple Health integration.
- Android Health Connect integration.
- Daily data synchronization.
- Data verification.
- Signed result submission.

## Phase 5 — Frontend

- Onboarding.
- Dashboard.
- Challenge creation.
- Challenge details.
- Daily check-ins.
- Wallet screen.
- Notifications.

## Phase 6 — Testing & Deployment

- Unit tests.
- Integration tests.
- Smart contract tests.
- End-to-end Testnet testing.
- Security audit.
- Mainnet readiness.

---

# 15. MVP Acceptance Criteria

The MVP will not be considered complete until the following requirements are satisfied.

### User & Wallet

- [ ] Users can register using Passkeys.
- [ ] Users can reconnect to their existing wallets.
- [ ] Users can sign transactions using their Stellar wallets.
- [ ] Users can view their XLM and USDC balances.

### Challenges

- [ ] Users can create challenges lasting between 1 and 30 days.
- [ ] Users can invite friends.
- [ ] Invited users can join challenges.
- [ ] Challenges cannot start until both participants deposit their stakes.
- [ ] Each challenge is limited to two participants.

### Check-ins

- [ ] Users can view their daily targets.
- [ ] Users can submit check-ins only for valid challenge days.
- [ ] Duplicate daily submissions are prevented.
- [ ] Manual backdated submissions are prohibited.
- [ ] Automatic verification results are securely recorded.

### Settlement

- [ ] The participant with more successful days receives the entire reward pool.
- [ ] Both participants receive their original stakes in case of a tie.
- [ ] Reward transactions are confirmed on the blockchain.
- [ ] Failed transactions cannot result in an incorrect settlement state.

### Security

- [ ] Unauthorized users cannot withdraw stakes.
- [ ] Unauthorized verifiers cannot submit results.
- [ ] Replay attacks are prevented.
- [ ] Token allowlisting is implemented.
- [ ] Security auditing is completed before Mainnet deployment.

---

# 16. Product Decisions & Open Questions

The following decisions define the current MVP scope:

| Topic | Decision |
|---|---|
| Participants | 2 users |
| Challenge duration | 1–30 days |
| Stake assets | XLM + USDC |
| Data verification | Automatic + manual |
| Winner determination | Number of successful days |
| Tie handling | Refund original stakes |
| Challenge activation | After both deposits |
| Daily records | One final record per user per day |
| Backdated records | Prohibited |
| Wallet | Stellar Passkey Smart Wallet |
| Blockchain | Soroban |
| Initial network | Stellar Testnet |
| Platform commission | None in MVP |

### Open Product Questions

1. How long should the challenge creator wait for the invited participant to accept?
2. Should a challenge automatically expire if the invitation is not accepted?
3. Should users receive additional time if the automatic verification service experiences downtime?
4. Should manual check-ins require approval from both participants, or should they only be available for trust-based challenges?
5. What cancellation and refund rules should apply if a participant wants to leave after a challenge starts?
6. Will the platform introduce a commission on reward pools in future versions?

---

# 17. Conclusion

StakeHabit's core value proposition is simple:

**Set a goal with a friend. Stake your assets. Prove your daily progress. The person who performs better wins the reward.**

The MVP should prioritize three essential experiences instead of focusing on complex social features or extensive DeFi integrations:

1. A simple and secure Stellar wallet experience powered by Passkeys.
2. A reliable and transparent two-person challenge system.
3. Secure staking and reward distribution through Soroban smart contracts.

Once these three components are successfully implemented, StakeHabit will have the technical and product foundation needed to evolve into a broader habit-building and social competition platform.