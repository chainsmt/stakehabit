/**
 * Prepares a fresh clone, so `pnpm dev` starts the whole app: writes
 * apps/api/.env with new Testnet keys, deploys contracts for them, and creates
 * the database tables. Set DATABASE_URL to use your own PostgreSQL instead of
 * the one in compose.yaml.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deploy, deployReferee, newAccount } from './testnet.ts';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const envFile = fileURLToPath(new URL('../.env', import.meta.url));
const RELAYER_URL = 'https://channels.openzeppelin.com/testnet';
const COMPOSE_DATABASE = 'postgresql://stakehabit@localhost:5433/stakehabit';

const databaseUrl = process.env.DATABASE_URL ?? COMPOSE_DATABASE;

function run(command: string, ...args: string[]) {
  execFileSync(command, args, {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: databaseUrl },
  });
}

if (existsSync(envFile)) {
  console.error('apps/api/.env exists already. Delete it to start over.');
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.log('Starting PostgreSQL');
  run('docker', 'compose', 'up', '--detach', '--wait');
}

console.log('Creating the database tables');
run('pnpm', '--filter', '@stakehabit/api', 'build');
run('pnpm', '--filter', '@stakehabit/api', 'db:deploy');

console.log('Creating Testnet accounts');
const [server, opponent] = await Promise.all([
  newAccount(),
  newAccount(),
]);

console.log('Deploying the contracts');
const referee = await deployReferee(server);
// Three-minute days, so a challenge with a friend ends while you watch.
const main = await deploy(server, referee, {
  day_seconds: 180n,
  invite_seconds: 3_600n,
  grace_seconds: 3_600n,
});
const practice = await deploy(server, referee, {
  day_seconds: 60n,
  invite_seconds: 3_600n,
  grace_seconds: 86_400n,
});
const showcase = await deploy(server, referee, {
  day_seconds: 30n,
  invite_seconds: 600n,
  grace_seconds: 86_400n,
});

// For the end-to-end tests.
const smoke = await deploy(server, referee, {
  day_seconds: 45n,
  invite_seconds: 180n,
  grace_seconds: 120n,
});

console.log('Requesting a Testnet key for fee sponsorship');
const response = await fetch(`${RELAYER_URL}/gen`);
if (!response.ok) throw new Error(`The relayer answered ${response.status}`);
const { apiKey } = (await response.json()) as { apiKey: string };

// Last, so that a failed run can simply be repeated.
writeFileSync(
  envFile,
  `# Written by pnpm bootstrap. Testnet only.
PORT=4000
DATABASE_URL=${databaseUrl}
WEB_ORIGIN=http://localhost:3000
RELAYER_URL=${RELAYER_URL}
RELAYER_API_KEY=${apiKey}
STAKEHABIT_CONTRACT_ID=${main}
REFEREE_CONTRACT_ID=${referee}
VERIFIER_SECRET=${server.secret()}
PRACTICE_CONTRACT_ID=${practice}
PRACTICE_SECRET=${opponent.secret()}
SHOWCASE_CONTRACT_ID=${showcase}
SMOKE_CONTRACT_ID=${smoke}
`,
  { mode: 0o600 },
);

console.log('\nReady. Run `pnpm dev` and open http://localhost:3000');
