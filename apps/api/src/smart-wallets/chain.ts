import { z } from 'zod'

import type { Fetch } from '../core/upstream'
import { rpcResult } from '../solana/rpc'
import { createLimiter } from './limiter'
import { rpcTransactionSchema, type RpcTransaction } from './parse-buys'

const MAX_SUPPORTED_TRANSACTION_VERSION = 0

const signatureInfoSchema = z.object({
  signature: z.string(),
  blockTime: z.number().int().nullable(),
  err: z.unknown().nullable(),
})
export type SignatureInfo = z.infer<typeof signatureInfoSchema>

export type WalletChain = {
  /** The newest signatures of the wallet, newest first, at most `limit`. */
  signatures(wallet: string, limit: number): Promise<SignatureInfo[]>
  /** The transaction with this signature; null when the node does not have it. */
  transaction(signature: string): Promise<RpcTransaction | null>
}

type ChainSettings = { url: string; timeoutMs: number; concurrency: number; maxPending: number }

/** The reads of the activity feed. They share one limiter, so many wallets and clients cannot flood the node. */
export function createWalletChain(
  { url, timeoutMs, concurrency, maxPending }: ChainSettings,
  fetchImpl: Fetch,
): WalletChain {
  const limited = createLimiter(concurrency, maxPending)

  function call<T>(method: string, params: unknown[], schema: z.ZodType<T>): Promise<T> {
    return limited(() => rpcResult({ fetchImpl, url, timeoutMs, method, params, resultSchema: schema }))
  }

  return {
    signatures: (wallet, limit) => call('getSignaturesForAddress', [wallet, { limit }], z.array(signatureInfoSchema)),
    transaction: (signature) =>
      call(
        'getTransaction',
        [signature, { encoding: 'jsonParsed', maxSupportedTransactionVersion: MAX_SUPPORTED_TRANSACTION_VERSION }],
        rpcTransactionSchema.nullable(),
      ),
  }
}
