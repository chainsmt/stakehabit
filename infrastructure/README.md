# Testnet deployments

| Deployment | Day length | Invitation | Grace period | Contract |
|---|---|---|---|---|
| `production` | 24 hours | 48 hours | 24 hours | `CAHPAJBX6VBHZBQPNSDZPN3OPLYZQMDE5UKG22D2U5ZOSNM5SKH4JOOB` |
| `practice` | 1 minute | 1 hour | 24 hours | `CBAA5UBZFNEX6GETYF6DEVHUJV7Q6K7GSR7LUHPX7GCVI5HUT622X6HI` |
| `showcase` | 30 seconds | 10 minutes | 24 hours | `CBQLJV3E3XEZSAX6WQNAVDUMQ3UKGENSERXEGZRC7ABXMEYQWLMZZO6S` |
| `demo` | 3 minutes | 1 hour | 3 minutes | `CDOJEIIDZLNII7T62UWNWQA6HLQ2D7FRRXXVZW5Z62DH2SDEN2K7V2JO` |
| `smoke` | 45 seconds | 3 minutes | 2 minutes | `CBP7UWKJWF7ZOJNVLHJ52Y6RIUL7DHOQF4RLFHGNE5KOQKUPT4O7EZIL` |

The verifier and the admin of all of them is the referee contract,
`CA5RJM7ITCJZHLZFENBPD7X53YGBMMMHNTENIWPCERSURLLX6DQQ3WZO`. It has no owner.

Before 29 December 2026 the verifier was a key on our server. Challenges from then
stay in `CAF3LJLV5IUDLTUPNFZEC6IQXBNSZU5NWD52NIVSC5MFSXBF6XLDW7WM` and practice rounds in
`CBUPOMV6BVJ6RZLETKFPMEHVQKAPHXGWQB5TXZVN4TVUUEBMNJNPP2SG`.

Stake limits are 1–100 XLM and 1–20 USDC. Testnet resets delete these
contracts; redeploy and update the table afterwards.

```bash
infrastructure/deploy-testnet.sh referee
REFEREE=C... infrastructure/deploy-testnet.sh production|practice|demo|smoke|showcase
infrastructure/smoke-test.sh SMOKE_CONTRACT_ID REFEREE_CONTRACT_ID
infrastructure/claim-test.sh CONTRACT_ID   # frozen recipient, about 4 minutes, see below
infrastructure/send-test-usdc.sh WALLET_ADDRESS AMOUNT
psql "$DATABASE_URL" -f infrastructure/metrics.sql   # pilot metrics
```

The scripts need the Stellar CLI; the smoke test also needs `jq`. Keys are
created as local Stellar CLI identities and are never stored in the repository.
`claim-test.sh` adds a token of its own, so it needs a contract with an admin key:
deploy one with `ADMIN=stakehabit-admin VERIFIER=stakehabit-verifier`, or use
`CAJMCBAVJB4VETMEQIKBENIA5PC6OSLNRMTOFSFH6P5ZXHPX44K6BGOQ`.

## Hosting on Vercel

One Vercel project serves the web app, and the API runs inside it
(`apps/web/src/app/api/[...path]/route.ts`). Use the `production` contract:
the background jobs run four times a day and after API requests, which fits its
24-hour grace period but not the few minutes of `demo` and `smoke`.

1. Create a Vercel project with the root directory `apps/web`, and connect a
   Neon database from the Vercel Marketplace. It sets `DATABASE_URL` and
   `DATABASE_URL_UNPOOLED`.
2. Set the remaining variables from `apps/api/.env.example` for the Production
   environment:
   - `WEB_ORIGIN`: the final `https://` address. Passkeys are bound to it, so
     wallets created on one address do not work on another.
   - `CRON_SECRET`: a long random value, for example `openssl rand -hex 32`.
   - `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`: a new pair for this site. A
     changed pair ends all existing reminders.
   - `REFEREE_CONTRACT_ID`: the verifier of all contracts here.
   - `LEGACY_CONTRACT_ID` and `LEGACY_PRACTICE_CONTRACT_ID`: earlier contracts
     without a referee, so that their challenges stay visible and can finish.
   - `PRACTICE_CONTRACT_ID` and `PRACTICE_SECRET`: a `practice` deployment, and
     the funded account that plays the opponent. Each
     round can cost it 5 test XLM. Leave both out to hide practice rounds.
   - `SHOWCASE_CONTRACT_ID`: a `showcase` deployment, for
     the demo at `/demo`. Leave it out to turn the demo off.
   - `VERIFIER_SECRET`: a funded account that sends the transactions of the
     background jobs. Use it only here, because the transactions of two servers
     would collide.
3. Connect the GitHub repository in the project's Git settings, so every push
   to `main` is published. The build applies new migrations first. To publish
   by hand, run `vercel deploy --prod` in a clean clone. The CLI does not read
   `.gitignore`; `.vercelignore` keeps secrets out of the upload.

To read what people wrote at `/feedback`, build the API and run the script with
the variables of the live site. Quote only messages that it marks as allowed:

```sh
pnpm --filter @stakehabit/api build
vercel env run -e production -- pnpm --filter @stakehabit/api feedback
```

GitHub Actions opens `/api/health` every hour (`.github/workflows/health.yml`).
It fails when the database is away or a finished challenge is not settled after
12 hours, and it starts the background jobs, so reminders arrive on time.
