import { Address, xdr } from '@stellar/stellar-sdk';
import { ACCOUNT_WASM_HASH, TESTNET_TOKENS } from '../config.js';

const USER_FUNCTIONS = new Set([
  'create_challenge',
  'join_challenge',
  'cancel_challenge',
  'finalize_challenge',
  'claim',
]);
const TOKENS = new Set(Object.values(TESTNET_TOKENS));
const MAX_AUTH_ENTRIES = 4;

export interface RelayRequest {
  /** Contract function, or `deploy_wallet`. */
  name: string;
  func: string;
  auth: string[];
}

export class RelayRejected extends Error {}

/**
 * Accepts only what the app needs to sponsor: wallet deployments with the
 * approved code, user calls to the StakeHabit contract, and token transfers.
 */
export function checkRelayRequest(
  body: unknown,
  stakehabitContractId: string,
): RelayRequest {
  const { func, auth } = (body ?? {}) as Partial<RelayRequest>;
  if (
    typeof func !== 'string' ||
    !Array.isArray(auth) ||
    auth.length > MAX_AUTH_ENTRIES ||
    !auth.every((entry) => typeof entry === 'string')
  ) {
    throw new RelayRejected('Expected { func, auth }');
  }

  let host: xdr.HostFunction;
  try {
    host = xdr.HostFunction.fromXdr(func, 'base64');
    for (const entry of auth) {
      xdr.SorobanAuthorizationEntry.fromXdr(entry, 'base64');
    }
  } catch {
    throw new RelayRejected('Invalid XDR');
  }
  const name = getAllowedName(host, stakehabitContractId);
  if (!name) throw new RelayRejected('This transaction is not sponsored');
  return { name, func, auth };
}

function getAllowedName(
  host: xdr.HostFunction,
  stakehabitContractId: string,
): string | null {
  if (host.type === 'hostFunctionTypeInvokeContract') {
    const contract = Address.fromScAddress(
      host.invokeContract.contractAddress,
    ).toString();
    const name = host.invokeContract.functionName.toString();
    const allowed =
      contract === stakehabitContractId
        ? USER_FUNCTIONS.has(name)
        : TOKENS.has(contract) && name === 'transfer';
    return allowed ? name : null;
  }
  if (host.type === 'hostFunctionTypeCreateContractV2') {
    const { executable } = host.createContractV2;
    const allowed =
      executable.type === 'contractExecutableWasm' &&
      Buffer.from(executable.wasmHash.toXdr()).toString('hex') ===
        ACCOUNT_WASM_HASH;
    return allowed ? 'deploy_wallet' : null;
  }
  return null;
}
