import { defineConfig, devices } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

// Not loaded into process.env, because PORT there is meant for the API.
const apiEnv = parseEnv(readFileSync('../api/.env', 'utf8'));

// A `smoke` deployment with 45-second days, for the referee in that file.
export const SMOKE_CONTRACT =
  apiEnv.SMOKE_CONTRACT_ID ??
  'CBP7UWKJWF7ZOJNVLHJ52Y6RIUL7DHOQF4RLFHGNE5KOQKUPT4O7EZIL';

// Runs against Stellar Testnet and needs apps/api/.env. Stop a running API
// first: the tests start their own with the smoke contract.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  timeout: 400_000,
  use: { ...devices['Pixel 7'], baseURL: 'http://localhost:3000' },
  webServer: [
    {
      command: 'pnpm --filter @stakehabit/api build && pnpm --filter @stakehabit/api start',
      port: 4000,
      env: { STAKEHABIT_CONTRACT_ID: SMOKE_CONTRACT },
      // A killed API keeps its job lease, and the next run would wait for it.
      gracefulShutdown: { signal: 'SIGTERM', timeout: 20_000 },
    },
    {
      command: 'pnpm build && pnpm start',
      port: 3000,
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
