import { rpc } from '@stellar/stellar-sdk';
import { NETWORK_PASSPHRASE, RPC_URL, TOKENS, type TokenCode } from './config';
import { patient } from './patient-rpc';

export type Balances = Record<TokenCode, bigint>;

const server = patient(new rpc.Server(RPC_URL));

async function balance(address: string, token: TokenCode): Promise<bigint> {
  const { balanceEntry } = await server.getAssetBalance(
    address,
    TOKENS[token].asset,
    NETWORK_PASSPHRASE,
  );
  return BigInt(balanceEntry?.amount ?? 0);
}

export async function getBalances(address: string): Promise<Balances> {
  const [XLM, USDC] = await Promise.all([
    balance(address, 'XLM'),
    balance(address, 'USDC'),
  ]);
  return { XLM, USDC };
}
