import {
  Address,
  Contract,
  nativeToScVal,
  Operation,
  type xdr,
} from '@stellar/stellar-sdk';
import { expect, test } from 'vitest';
import { ACCOUNT_WASM_HASH, TESTNET_TOKENS } from '../config.js';
import { checkRelayRequest } from './relay-policy.js';

const STAKEHABIT = 'CAU6ZATRHORSB7DKMM5FJLN3LYWSGR2RAJVRWIPCGNGNHDALCFEKJ2ZF';
const OTHER = 'CB2PHT4KWXB7RD4YEXM23NBKURKCE5ANK7MO5CZPXP5EWBAAW6PSKI7B';

function encode(operation: xdr.Operation): string {
  const { body } = operation;
  if (body.type !== 'invokeHostFunction') throw new Error(body.type);
  return body.invokeHostFunctionOp.hostFunction.toXdr('base64');
}
const call = (contract: string, name: string) =>
  encode(new Contract(contract).call(name, nativeToScVal(1, { type: 'u32' })));
const deploy = (wasmHash: string) =>
  encode(
    Operation.createCustomContract({
      address: Address.fromString(OTHER),
      wasmHash: Buffer.from(wasmHash, 'hex'),
      salt: Buffer.alloc(32),
    }),
  );
const check = (func: unknown, auth: unknown = []) =>
  checkRelayRequest({ func, auth }, [STAKEHABIT]);

test.each([
  ['a StakeHabit user call', 'create_challenge', call(STAKEHABIT, 'create_challenge')],
  ['a token transfer', 'transfer', call(TESTNET_TOKENS.USDC, 'transfer')],
  ['an approved wallet deployment', 'deploy_wallet', deploy(ACCOUNT_WASM_HASH)],
])('sponsors %s', (_, name, func) => {
  expect(check(func)).toEqual({ name, func, auth: [] });
});

test('names the wallet whose Passkeys change', () => {
  const func = call(OTHER, 'add_context_rule');
  const name = 'add_context_rule';
  expect(check(func)).toEqual({ name, wallet: OTHER, func, auth: [] });
});

test.each([
  ['an admin call', call(STAKEHABIT, 'pause')],
  ['another contract', call(OTHER, 'create_challenge')],
  ['another token function', call(TESTNET_TOKENS.XLM, 'approve')],
  ['an unapproved deployment', deploy('00'.repeat(32))],
])('rejects %s', (_, func) => {
  expect(() => check(func)).toThrow('not sponsored');
});

test('rejects malformed requests', () => {
  const func = call(STAKEHABIT, 'claim');
  expect(() => checkRelayRequest(undefined, [STAKEHABIT])).toThrow('Expected');
  expect(() => check(func, 'x')).toThrow('Expected');
  expect(() => check(func, Array(5).fill('x'))).toThrow('Expected');
  expect(() => check('garbage')).toThrow('Invalid XDR');
  expect(() => check(func, ['garbage'])).toThrow('Invalid XDR');
});
