# Testnet deployments

| Deployment | Day length | Invitation | Grace period | Contract |
|---|---|---|---|---|
| `production` | 24 hours | 48 hours | 24 hours | `CAF3LJLV5IUDLTUPNFZEC6IQXBNSZU5NWD52NIVSC5MFSXBF6XLDW7WM` |
| `demo` | 3 minutes | 1 hour | 3 minutes | `CAXPXMMZJLJN6YUESOGMWZU3C4J3VSTMNFBW4PBXOMMLJL2XF2THAPWV` |
| `smoke` | 20 seconds | 10 minutes | 20 seconds | `CDICGKWQPYUYDUHRASSEO4MICU6RPOOYQTBCMSPT5HDNTLICRGOIWX3I` |

Stake limits are 1–100 XLM and 1–20 USDC. Testnet resets delete these
contracts; redeploy and update the table afterwards.

```bash
infrastructure/deploy-testnet.sh production|demo|smoke
infrastructure/smoke-test.sh SMOKE_CONTRACT_ID
```

Both scripts need the Stellar CLI; the smoke test also needs `jq`. Keys are
created as local Stellar CLI identities and are never stored in the repository.
