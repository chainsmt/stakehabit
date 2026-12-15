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
  if (!isAllowed(host, stakehabitContractId)) {
    throw new RelayRejected('This transaction is not sponsored');
  }
  return { func, auth };
}

function isAllowed(host: xdr.HostFunction, stakehabitContractId: string) {
  if (host.type === 'hostFunctionTypeInvokeContract') {
    const contract = Address.fromScAddress(
      host.invokeContract.contractAddress,
    ).toString();
    const name = host.invokeContract.functionName.toString();
    if (contract === stakehabitContractId) return USER_FUNCTIONS.has(name);
    return TOKENS.has(contract) && name === 'transfer';
  }
  if (host.type === 'hostFunctionTypeCreateContractV2') {
    const { executable } = host.createContractV2;
    return (
      executable.type === 'contractExecutableWasm' &&
      Buffer.from(executable.wasmHash.toXdr()).toString('hex') ===
        ACCOUNT_WASM_HASH
    );
  }
  return false;
}
