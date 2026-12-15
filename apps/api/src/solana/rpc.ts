import { z } from 'zod'

import { fetchJson, UpstreamError, type Fetch } from '../core/upstream'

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

/** One call whose answer is the `result` field, checked by `resultSchema`. A node error or a bad result is an UpstreamError. */
export async function rpcResult<T>(
  request: Omit<RpcRequest<unknown>, 'schema'> & { resultSchema: z.ZodType<T> },
): Promise<T> {
  const { resultSchema, ...call } = request
  const envelope = await rpcRequest({ ...call, schema: rpcEnvelopeSchema })
  if (envelope.error) {
    throw new UpstreamError(RPC_SERVICE, `${RPC_SERVICE} error on ${call.method}: ${envelope.error.message}`)
  }
  const parsed = resultSchema.safeParse(envelope.result)
  if (!parsed.success) {
    throw new UpstreamError(RPC_SERVICE, `${RPC_SERVICE} ${call.method} result failed validation`)
  }
  return parsed.data
}

/** The error for an answer that has no usable result; `message` is the error text of the node, if it sent one. */
export function rpcFailed(what: string, message: string | undefined): UpstreamError {
  return new UpstreamError(RPC_SERVICE, `${RPC_SERVICE} could not ${what}: ${message ?? 'no result'}`)
}
