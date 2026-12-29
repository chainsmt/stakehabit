import {
  BASE_FEE,
  contract,
  Keypair,
  Networks,
  Operation,
  rpc,
  TransactionBuilder,
} from '@stellar/stellar-sdk';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { retryBusy } from '../src/stellar/retry-busy.ts';

export const RPC_URL = 'https://soroban-testnet.stellar.org';
export const XLM = 'CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC';
export const USDC = 'CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA';
export const server = new rpc.Server(RPC_URL);

// A busy node refuses requests without looking at them, so repeating them is
// safe for transactions too.
const post = server.httpClient.post.bind(server.httpClient);
server.httpClient.post = (...request: Parameters<typeof post>) =>
  retryBusy(async () => {
    const response = await post(...request);
    const { error } = (response.data ?? {}) as { error?: { code?: unknown } };
    if (error) throw error;
    return response;
  }, [1_000, 2_000, 4_000, 8_000]);

const readWasm = (name: string) =>
  readFileSync(new URL(`../../../contracts/${name}.wasm`, import.meta.url));
const STAKEHABIT = readWasm('stakehabit');
const REFEREE = readWasm('referee');
export const WASM_HASH = sha256(STAKEHABIT);
export const REFEREE_HASH = sha256(REFEREE);

export interface Timing {
  day_seconds: bigint;
  invite_seconds: bigint;
  grace_seconds: bigint;
}

export function sha256(data: Uint8Array): string {
  return createHash('sha256').update(data).digest('hex');
}

/** Creates an account with test XLM. */
export async function newAccount(): Promise<Keypair> {
  const keypair = Keypair.random();
  await server.fundAddress(keypair.publicKey());
  return keypair;
}

export function options(keypair: Keypair) {
  return {
    rpcUrl: RPC_URL,
    server,
    networkPassphrase: Networks.TESTNET,
    publicKey: keypair.publicKey(),
    ...contract.basicNodeSigner(keypair, Networks.TESTNET),
  };
}

/** Deploys contracts/referee.wasm, which has no owner and no settings. */
export async function deployReferee(payer: Keypair): Promise<string> {
  await installCode(payer, REFEREE);
  const deployment = await contract.Client.deploy(null, {
    ...options(payer),
    wasmHash: REFEREE_HASH,
  });
  const { result } = await deployment.signAndSend();
  return result.options.contractId;
}

/**
 * Deploys contracts/stakehabit.wasm. The referee is also the admin, and has no
 * function for that role, so nobody can change the rules afterwards.
 */
export async function deploy(
  payer: Keypair,
  referee: string,
  timing: Timing,
): Promise<string> {
  await installCode(payer, STAKEHABIT);
  const limits = (max: bigint) => ({
    min_stake: 10_000_000n,
    max_stake: max,
    max_manual_stake: max,
  });
  const deployment = await contract.Client.deploy(
    {
      admin: referee,
      verifier: referee,
      timing,
      tokens: [
        { token: XLM, limits: limits(1_000_000_000n) },
        { token: USDC, limits: limits(200_000_000n) },
      ],
    },
    { ...options(payer), wasmHash: WASM_HASH },
  );
  const { result } = await deployment.signAndSend();
  return result.options.contractId;
}

/** Uploads the code, unless Testnet has it already. */
async function installCode(payer: Keypair, wasm: Buffer): Promise<void> {
  const known = await server
    .getContractWasmByHash(sha256(wasm), 'hex')
    .catch(() => null);
  if (known) return;
  const transaction = new TransactionBuilder(
    await server.getAccount(payer.publicKey()),
    { fee: BASE_FEE, networkPassphrase: Networks.TESTNET },
  )
    .addOperation(Operation.uploadContractWasm({ wasm }))
    .setTimeout(60)
    .build();
  const prepared = await server.prepareTransaction(transaction);
  prepared.sign(payer);
  const { hash } = await server.sendTransaction(prepared);
  const { status } = await server.pollTransaction(hash, { attempts: 30 });
  if (status !== 'SUCCESS') throw new Error(`The upload ended as ${status}`);
}
