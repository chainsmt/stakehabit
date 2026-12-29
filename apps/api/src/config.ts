import { Networks } from '@stellar/stellar-sdk';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export function loadConfig() {
  return {
    databaseUrl: required('DATABASE_URL'),
    /** Origin of the web app. Passkeys are bound to its host name. */
    webOrigin: required('WEB_ORIGIN'),
    relayerUrl: required('RELAYER_URL'),
    relayerApiKey: required('RELAYER_API_KEY'),
    stakehabitContractId: required('STAKEHABIT_CONTRACT_ID'),
    /** Verifier of the contracts above and below. Counts signed check-ins. */
    refereeContractId: required('REFEREE_CONTRACT_ID'),
    /**
     * Earlier contracts, whose verifier is our key instead of the referee.
     * They get no new challenges, but the ones in them can finish.
     */
    legacy: {
      contractId: process.env.LEGACY_CONTRACT_ID,
      practiceContractId: process.env.LEGACY_PRACTICE_CONTRACT_ID,
    },
    /** Pays for the transactions of the background jobs. */
    verifierSecret: required('VERIFIER_SECRET'),
    /** Contract with one-minute days, and the opponent's account in it. */
    practice: loadPractice(),
    /** Contract with 30-second days, for the demo that plays itself. */
    showcaseContractId: process.env.SHOWCASE_CONTRACT_ID || null,
    /** Set on serverless hosting only, see JobsService. */
    cronSecret: process.env.CRON_SECRET,
    /** Key pair for web push. Without it, notifications are off. */
    vapidPublicKey: process.env.VAPID_PUBLIC_KEY,
    vapidPrivateKey: process.env.VAPID_PRIVATE_KEY,
  };
}

function loadPractice() {
  const contractId = process.env.PRACTICE_CONTRACT_ID;
  const secret = process.env.PRACTICE_SECRET;
  return contractId && secret ? { contractId, secret } : null;
}

export type Config = ReturnType<typeof loadConfig>;
export const CONFIG = Symbol('CONFIG');

/** The contracts whose challenges this API serves. */
export function contractIds(config: Config): string[] {
  const { showcaseContractId } = config;
  return [
    ...duelContractIds(config),
    ...practiceContractIds(config),
    ...(showcaseContractId ? [showcaseContractId] : []),
  ];
}

/** For challenges between two people. */
export function duelContractIds(config: Config): string[] {
  const { stakehabitContractId, legacy } = config;
  return [stakehabitContractId, legacy.contractId].filter(
    (id) => typeof id === 'string',
  );
}

export function practiceContractIds({ practice, legacy }: Config): string[] {
  return [practice?.contractId, legacy.practiceContractId].filter(
    (id) => typeof id === 'string',
  );
}

/** Whether our key records the results there, and not the referee. */
export function isLegacy({ legacy }: Config, contractAddress: string): boolean {
  return Object.values(legacy).includes(contractAddress);
}

export const RPC_URL = 'https://soroban-testnet.stellar.org';
export const NETWORK_PASSPHRASE = Networks.TESTNET;

/** Smart account code that new wallets may be deployed with. */
export const ACCOUNT_WASM_HASH =
  'c514d35ea67eaea9bfc1fb3327854c0c06111bc1ddebd4fe217c504c1004b9e1';
export const WEBAUTHN_VERIFIER =
  'CC7EKIHQP3TN4CARQDND6CEOY2UXLWWC2X5GHTD5NLAT7BG5GPZIOM3F';

export const TESTNET_TOKENS = {
  XLM: 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC',
  USDC: 'CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA',
};
