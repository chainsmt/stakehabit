# Testnet deployments

| Deployment | Day length | Invitation | Grace period | Contract |
|---|---|---|---|---|
| `production` | 24 hours | 48 hours | 24 hours | `CB2PHT4KWXB7RD4YEXM23NBKURKCE5ANK7MO5CZPXP5EWBAAW6PSKI7B` |
| `demo` | 3 minutes | 1 hour | 3 minutes | `CAU6ZATRHORSB7DKMM5FJLN3LYWSGR2RAJVRWIPCGNGNHDALCFEKJ2ZF` |
| `smoke` | 20 seconds | 10 minutes | 20 seconds | `CBM6A7ADFQ6KTW5XPUHHHDFZ3JASFDMN7KXSV6TEHFLV7764ZLTCK3ZG` |

Stake limits are 1–100 XLM and 1–20 USDC. Testnet resets delete these
contracts; redeploy and update the table afterwards.

```bash
infrastructure/deploy-testnet.sh production|demo|smoke
infrastructure/smoke-test.sh SMOKE_CONTRACT_ID
```

Both scripts need the Stellar CLI; the smoke test also needs `jq`. Keys are
created as local Stellar CLI identities and are never stored in the repository.
