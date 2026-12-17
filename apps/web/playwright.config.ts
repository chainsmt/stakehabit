import { defineConfig, devices } from '@playwright/test';

// Runs against Stellar Testnet. Needs apps/api/.env with a relayer key.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  timeout: 120_000,
  use: { ...devices['Pixel 7'], baseURL: 'http://localhost:3000' },
  webServer: [
    {
      command: 'pnpm --filter @stakehabit/api build && pnpm --filter @stakehabit/api start',
      port: 4000,
      reuseExistingServer: true,
    },
    {
      command: 'pnpm build && pnpm start',
      port: 3000,
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
