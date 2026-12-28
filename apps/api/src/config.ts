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
    verifierSecret: required('VERIFIER_SECRET'),
    /** Set on serverless hosting only, see JobsService. */
    cronSecret: process.env.CRON_SECRET,
    /** Key pair for web push. Without it, notifications are off. */
    vapidPublicKey: process.env.VAPID_PUBLIC_KEY,
    vapidPrivateKey: process.env.VAPID_PRIVATE_KEY,
  };
}

export type Config = ReturnType<typeof loadConfig>;
export const CONFIG = Symbol('CONFIG');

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
