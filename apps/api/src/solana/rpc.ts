import { z } from 'zod'

import { fetchJson, type Fetch } from '../core/upstream'

export const RPC_SERVICE = 'solana-rpc'

/** The JSON-RPC answer: a result or an error, whatever the method. The caller validates the result. */
export const rpcEnvelopeSchema = z.object({
  result: z.unknown().optional(),
  error: z.object({ message: z.string() }).optional(),
})

type RpcRequest<T> = {
  fetchImpl: Fetch
  url: string
  timeoutMs: number
  method: string
  params: unknown[]
  /** Validates the whole answer. */
  schema: z.ZodType<T>
}

/** One JSON-RPC 2.0 call to the Solana node. */
export function rpcRequest<T>({ fetchImpl, url, timeoutMs, method, params, schema }: RpcRequest<T>): Promise<T> {
  return fetchJson({
    fetchImpl,
    service: RPC_SERVICE,
    url: new URL(url),
    init: {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    },
    schema,
    timeoutMs,
  })
}
