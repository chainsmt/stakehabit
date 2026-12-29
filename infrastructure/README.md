# Testnet deployments

| Deployment | Day length | Invitation | Grace period | Contract |
|---|---|---|---|---|
| `production` | 24 hours | 48 hours | 24 hours | `CAF3LJLV5IUDLTUPNFZEC6IQXBNSZU5NWD52NIVSC5MFSXBF6XLDW7WM` |
| `practice` | 1 minute | 1 hour | 24 hours | `CBUPOMV6BVJ6RZLETKFPMEHVQKAPHXGWQB5TXZVN4TVUUEBMNJNPP2SG` |
| `showcase` | 20 seconds | 10 minutes | 24 hours | `CAITH4Q4L5F6RCV72QX2V3WM4VFHCURUQRMNMUBQ2MOG4J2MZMUGU2ZZ` |
| `demo` | 3 minutes | 1 hour | 3 minutes | `CAXPXMMZJLJN6YUESOGMWZU3C4J3VSTMNFBW4PBXOMMLJL2XF2THAPWV` |
| `smoke` | 45 seconds | 3 minutes | 2 minutes | `CAJMCBAVJB4VETMEQIKBENIA5PC6OSLNRMTOFSFH6P5ZXHPX44K6BGOQ` |

Stake limits are 1–100 XLM and 1–20 USDC. Testnet resets delete these
contracts; redeploy and update the table afterwards.

```bash
infrastructure/deploy-testnet.sh production|practice|demo|smoke|showcase
infrastructure/smoke-test.sh SMOKE_CONTRACT_ID
infrastructure/claim-test.sh SMOKE_CONTRACT_ID   # frozen recipient, about 4 minutes
infrastructure/send-test-usdc.sh WALLET_ADDRESS AMOUNT
psql "$DATABASE_URL" -f infrastructure/metrics.sql   # pilot metrics
```

The scripts need the Stellar CLI; the smoke test also needs `jq`. Keys are
created as local Stellar CLI identities and are never stored in the repository.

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
   - `PRACTICE_CONTRACT_ID` and `PRACTICE_SECRET`: a `practice` deployment with
     the same verifier, and the funded account that plays the opponent. Each
     round can cost it 5 test XLM. Leave both out to hide practice rounds.
   - `SHOWCASE_CONTRACT_ID`: a `showcase` deployment with the same verifier, for
     the demo at `/demo`. Leave it out to turn the demo off.
   - `VERIFIER_SECRET`: use a key that is only used here. Two databases must
     not share a verifier, because their transactions would collide.
3. Connect the GitHub repository in the project's Git settings, so every push
   to `main` is published. The build applies new migrations first. To publish
   by hand, run `vercel deploy --prod` in a clean clone. The CLI does not read
   `.gitignore`; `.vercelignore` keeps secrets out of the upload.

GitHub Actions opens `/api/health` every hour (`.github/workflows/health.yml`).
It fails when the database is away or a finished challenge is not settled after
12 hours, and it starts the background jobs, so reminders arrive on time.
