import { xdr } from '@stellar/stellar-sdk';

/** Stellar refuses these before a transaction runs, so nothing has happened. */
const NOT_RUN: string[] = ['txTooLate', 'txBadSeq', 'txInsufficientFee'];

/** The relayer passes on Stellar's answer as XDR, inside its error message. */
function stellarResult(error: unknown): string | undefined {
  const text = (error as { message?: unknown } | null)?.message;
  const [encoded] = /AAAA[A-Za-z0-9+/]{16,}={0,2}/.exec(String(text)) ?? [];
  if (!encoded) return undefined;
  try {
    return xdr.TransactionResult.fromXdr(encoded, 'base64').result.type;
  } catch {
    return undefined;
  }
}

/**
 * Sends again when the relayer's own transaction came too late for Stellar.
 * The signed call inside it is unused then, and it can only be used once.
 */
export async function retryLate<T>(
  send: () => Promise<T>,
  delaysMs = [500, 1_500],
): Promise<T> {
  for (const delay of delaysMs) {
    try {
      return await send();
    } catch (error) {
      if (!NOT_RUN.includes(stellarResult(error) ?? '')) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  return send();
}
