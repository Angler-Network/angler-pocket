import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'

// JSON-RPC requests from the app are small; a signed Solana transaction is at most 1232 bytes before encoding.
const MAX_BODY_BYTES = 64 * 1024

export function rpcRoutes(solanaRpcUrl: string, fetchImpl: typeof fetch = fetch) {
  const routes = new Hono()

  routes.post('/rpc', bodyLimit({ maxSize: MAX_BODY_BYTES }), async (c) => {
    const upstream = await fetchImpl(solanaRpcUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: await c.req.text(),
    })
    return new Response(upstream.body, {
      status: upstream.status,
      headers: { 'content-type': upstream.headers.get('content-type') ?? 'application/json' },
    })
  })

  return routes
}
