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

const WASM = readFileSync(
  new URL('../../../contracts/stakehabit.wasm', import.meta.url),
);
export const WASM_HASH = sha256(WASM);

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

/** Deploys the contract from contracts/stakehabit.wasm. */
export async function deploy(
  admin: Keypair,
  verifier: string,
  timing: Timing,
): Promise<string> {
  await installCode(admin);
  const limits = (max: bigint) => ({
    min_stake: 10_000_000n,
    max_stake: max,
    max_manual_stake: max,
  });
  const deployment = await contract.Client.deploy(
    {
      admin: admin.publicKey(),
      verifier,
      timing,
      tokens: [
        { token: XLM, limits: limits(1_000_000_000n) },
        { token: USDC, limits: limits(200_000_000n) },
      ],
    },
    { ...options(admin), wasmHash: WASM_HASH },
  );
  const { result } = await deployment.signAndSend();
  return result.options.contractId;
}

/** Uploads the code, unless Testnet has it already. */
async function installCode(admin: Keypair): Promise<void> {
  const known = await server
    .getContractWasmByHash(WASM_HASH, 'hex')
    .catch(() => null);
  if (known) return;
  const transaction = new TransactionBuilder(
    await server.getAccount(admin.publicKey()),
    { fee: BASE_FEE, networkPassphrase: Networks.TESTNET },
  )
    .addOperation(Operation.uploadContractWasm({ wasm: WASM }))
    .setTimeout(60)
    .build();
  const prepared = await server.prepareTransaction(transaction);
  prepared.sign(admin);
  const { hash } = await server.sendTransaction(prepared);
  const { status } = await server.pollTransaction(hash, { attempts: 30 });
  if (status !== 'SUCCESS') throw new Error(`The upload ended as ${status}`);
}
