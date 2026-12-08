import { describe, expect, it } from 'vitest'

import { rpcRoutes } from './rpc'

describe('rpc proxy', () => {
  it('forwards the JSON-RPC body to the configured RPC and returns its answer', async () => {
    let seen: { url: string; body: string } | undefined
    const fakeFetch: typeof fetch = (input, init) => {
      seen = { url: input instanceof Request ? input.url : input.toString(), body: init?.body as string }
      return Promise.resolve(Response.json({ jsonrpc: '2.0', id: 1, result: 42 }))
    }
    const app = rpcRoutes('https://rpc.example/key-in-path', fakeFetch)
    const request = { jsonrpc: '2.0', id: 1, method: 'getBalance', params: ['x'] }

    const response = await app.request('/rpc', { method: 'POST', body: JSON.stringify(request) })

    expect(seen).toEqual({ url: 'https://rpc.example/key-in-path', body: JSON.stringify(request) })
    expect(await response.json()).toEqual({ jsonrpc: '2.0', id: 1, result: 42 })
  })

  it('rejects oversized bodies before calling the RPC', async () => {
    let called = false
    const app = rpcRoutes('https://rpc.example', () => {
      called = true
      return Promise.resolve(new Response())
    })
    const response = await app.request('/rpc', { method: 'POST', body: 'x'.repeat(65 * 1024) })
    expect(response.status).toBe(413)
    expect(called).toBe(false)
  })
})
