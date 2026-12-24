# StakeHabit

Challenge a friend to a daily habit and stake XLM or USDC on it. Whoever has
more successful days takes the pool; a tie returns both stakes. Runs on Stellar
Testnet.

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
