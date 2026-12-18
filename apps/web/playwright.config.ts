import { defineConfig, devices } from '@playwright/test';

// The `smoke` deployment has 45-second days (see infrastructure/README.md).
const SMOKE_CONTRACT = 'CB7INZXKAPID2H7ODILX2XLUG3GTXHY53IZXV6XFJWHGECB2YFWJOKIH';

// Runs against Stellar Testnet and needs apps/api/.env. Stop a running API
// first: the tests start their own with the smoke contract.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  timeout: 300_000,
  use: { ...devices['Pixel 7'], baseURL: 'http://localhost:3000' },
  webServer: [
    {
      command: 'pnpm --filter @stakehabit/api build && pnpm --filter @stakehabit/api start',
      port: 4000,
      env: { STAKEHABIT_CONTRACT_ID: SMOKE_CONTRACT },
    },
    {
      command: 'pnpm build && pnpm start',
      port: 3000,
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
