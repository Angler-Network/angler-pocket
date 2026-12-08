import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { z } from 'zod'

const MAX_BODY_BYTES = 16 * 1024

// Only the reads the app makes: wallet balance and fees, the .skr domain and the Genesis Token lookup.
const ALLOWED_METHODS = [
  'getAccountInfo',
  'getBalance',
  'getFeeForMessage',
  'getLatestBlockhash',
  'getMultipleAccounts',
  'getProgramAccounts',
  'getSignaturesForAddress',
  'getTokenAccountsByOwner',
] as const

const JSON_RPC_ERRORS = {
  invalidRequest: -32600,
  methodNotFound: -32601,
  internal: -32603,
} as const

const idSchema = z.union([z.string(), z.number(), z.null()])

const requestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: idSchema,
  method: z.string(),
  params: z.array(z.unknown()).optional(),
})

// An unfiltered getProgramAccounts scans a whole program; the app always filters and slices.
const programAccountsOptionsSchema = z.object({
  filters: z.array(z.unknown()).min(1),
  dataSlice: z.object({ offset: z.number(), length: z.number() }),
})

type JsonRpcId = z.infer<typeof idSchema>

function rpcError(id: JsonRpcId, code: number, message: string, status: 400 | 413 | 502 | 504) {
  return Response.json({ jsonrpc: '2.0', id, error: { code, message } }, { status })
}

function isAllowed(method: string): boolean {
  return (ALLOWED_METHODS as readonly string[]).includes(method)
}

function hasBoundedParams(method: string, params: unknown[] | undefined): boolean {
  if (method !== 'getProgramAccounts') return true
  return programAccountsOptionsSchema.safeParse(params?.[1]).success
}

export function rpcRoutes(solanaRpcUrl: string, timeoutMs: number, fetchImpl: typeof fetch = fetch) {
  const routes = new Hono()

  routes.post(
    '/rpc',
    bodyLimit({
      maxSize: MAX_BODY_BYTES,
      onError: () => rpcError(null, JSON_RPC_ERRORS.invalidRequest, 'request too large', 413),
    }),
    async (c) => {
      const parsed = requestSchema.safeParse(await c.req.json().catch(() => undefined))
      if (!parsed.success) return rpcError(null, JSON_RPC_ERRORS.invalidRequest, 'invalid request', 400)
      const request = parsed.data
      if (!isAllowed(request.method) || !hasBoundedParams(request.method, request.params)) {
        return rpcError(request.id, JSON_RPC_ERRORS.methodNotFound, 'method not allowed', 400)
      }

      let upstream: Response
      try {
        upstream = await fetchImpl(solanaRpcUrl, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(timeoutMs),
        })
      } catch (error) {
        const timedOut = error instanceof DOMException && error.name === 'TimeoutError'
        console.error(`rpc upstream ${timedOut ? 'timeout' : 'unreachable'}`)
        return rpcError(request.id, JSON_RPC_ERRORS.internal, 'upstream unavailable', timedOut ? 504 : 502)
      }

      const isJson = upstream.headers.get('content-type')?.includes('application/json') ?? false
      if (!upstream.ok || !isJson) {
        console.error(`rpc upstream answered ${upstream.status}`)
        return rpcError(request.id, JSON_RPC_ERRORS.internal, 'upstream error', 502)
      }
      return new Response(upstream.body, { status: 200, headers: { 'content-type': 'application/json' } })
    },
  )

  return routes
}
