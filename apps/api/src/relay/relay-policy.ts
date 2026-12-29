import { Address, xdr } from '@stellar/stellar-sdk';
import { ACCOUNT_WASM_HASH, TESTNET_TOKENS } from '../config.js';

const USER_FUNCTIONS = new Set([
  'create_challenge',
  'join_challenge',
  'cancel_challenge',
  'finalize_challenge',
  'claim',
]);
/** Calls to the referee, as long as they are about our contracts. */
const REFEREE_FUNCTIONS = new Set(['check_in', 'close_day']);
/** Calls to a person's own wallet, to manage its Passkeys. */
const WALLET_FUNCTIONS = new Set(['add_context_rule', 'remove_context_rule']);
const TOKENS = new Set(Object.values(TESTNET_TOKENS));
const MAX_AUTH_ENTRIES = 4;

export interface RelayRequest {
  /** Contract function, or `deploy_wallet`. */
  name: string;
  func: string;
  auth: string[];
  /** Set when the call is only sponsored if this is a StakeHabit wallet. */
  wallet?: string;
}

export interface Contracts {
  stakehabit: string[];
  referee: string;
}

export class RelayRejected extends Error {}

/**
 * Accepts only what the app needs to sponsor: wallet deployments with the
 * approved code, user calls to the StakeHabit contracts and their referee, token
 * transfers, and Passkey changes, where the caller must check that `wallet` is known.
 */
export function checkRelayRequest(
  body: unknown,
  contracts: Contracts,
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
  const allowed = getAllowed(host, contracts);
  if (!allowed) throw new RelayRejected('This transaction is not sponsored');
  return { ...allowed, func, auth };
}

function getAllowed(
  host: xdr.HostFunction,
  { stakehabit, referee }: Contracts,
): { name: string; wallet?: string } | null {
  if (host.type === 'hostFunctionTypeInvokeContract') {
    const contract = Address.fromScAddress(
      host.invokeContract.contractAddress,
    ).toString();
    const name = host.invokeContract.functionName.toString();
    if (stakehabit.includes(contract)) {
      return USER_FUNCTIONS.has(name) ? { name } : null;
    }
    if (contract === referee) {
      const [target] = host.invokeContract.args;
      return REFEREE_FUNCTIONS.has(name) &&
        target?.type === 'scvAddress' &&
        stakehabit.includes(Address.fromScVal(target).toString())
        ? { name }
        : null;
    }
    if (TOKENS.has(contract)) return name === 'transfer' ? { name } : null;
    return WALLET_FUNCTIONS.has(name) ? { name, wallet: contract } : null;
  }
  if (host.type === 'hostFunctionTypeCreateContractV2') {
    const { executable } = host.createContractV2;
    const allowed =
      executable.type === 'contractExecutableWasm' &&
      Buffer.from(executable.wasmHash.toXdr()).toString('hex') ===
        ACCOUNT_WASM_HASH;
    return allowed ? { name: 'deploy_wallet' } : null;
  }
  return null;
}
