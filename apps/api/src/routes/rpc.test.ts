import { describe, expect, it } from 'vitest'

import { rpcRoutes } from './rpc'

const TIMEOUT_MS = 1000

function recordingFetch(reply: () => Promise<Response>) {
  const calls: { url: string; body: string }[] = []
  const fetchImpl: typeof fetch = (input, init) => {
    calls.push({ url: input instanceof Request ? input.url : input.toString(), body: init?.body as string })
    return reply()
  }
  return { calls, fetchImpl }
}

function post(app: ReturnType<typeof rpcRoutes>, body: unknown) {
  return app.request('/rpc', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) })
}

describe('rpc proxy', () => {
  it('forwards an allowed read to the configured RPC and returns its answer', async () => {
    const { calls, fetchImpl } = recordingFetch(() =>
      Promise.resolve(Response.json({ jsonrpc: '2.0', id: 1, result: 42 })),
    )
    const app = rpcRoutes('https://rpc.example/key-in-path', TIMEOUT_MS, fetchImpl)
    const request = { jsonrpc: '2.0', id: 1, method: 'getBalance', params: ['x'] }

    const response = await post(app, request)

    expect(calls).toEqual([{ url: 'https://rpc.example/key-in-path', body: JSON.stringify(request) }])
    expect(await response.json()).toEqual({ jsonrpc: '2.0', id: 1, result: 42 })
  })

  it.each([
    ['a method outside the allowlist', -32601, { jsonrpc: '2.0', id: 1, method: 'sendTransaction', params: ['tx'] }],
    ['an unfiltered program scan', -32601, { jsonrpc: '2.0', id: 1, method: 'getProgramAccounts', params: ['p', {}] }],
    ['a batch', -32600, [{ jsonrpc: '2.0', id: 1, method: 'getBalance', params: ['x'] }]],
    ['a body that is not JSON', -32600, 'not json'],
  ])('refuses %s without calling the RPC', async (_name, code, body) => {
    const { calls, fetchImpl } = recordingFetch(() => Promise.resolve(Response.json({})))
    const response = await post(rpcRoutes('https://rpc.example', TIMEOUT_MS, fetchImpl), body)

    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ jsonrpc: '2.0', error: { code } })
    expect(calls).toHaveLength(0)
  })

  it('rejects oversized bodies before calling the RPC', async () => {
    const { calls, fetchImpl } = recordingFetch(() => Promise.resolve(new Response()))
    const response = await post(rpcRoutes('https://rpc.example', TIMEOUT_MS, fetchImpl), 'x'.repeat(65 * 1024))

    expect(response.status).toBe(413)
    expect(calls).toHaveLength(0)
  })

  it('hides an upstream error page behind a JSON-RPC error', async () => {
    const { fetchImpl } = recordingFetch(() =>
      Promise.resolve(
        new Response('<html>plan key abc</html>', { status: 403, headers: { 'content-type': 'text/html' } }),
      ),
    )
    const response = await post(rpcRoutes('https://rpc.example', TIMEOUT_MS, fetchImpl), {
      jsonrpc: '2.0',
      id: 7,
      method: 'getBalance',
      params: ['x'],
    })

    expect(response.status).toBe(502)
    expect(await response.text()).not.toContain('key')
  })

  it('answers a JSON-RPC error when the RPC is unreachable', async () => {
    const { fetchImpl } = recordingFetch(() => Promise.reject(new TypeError('fetch failed')))
    const response = await post(rpcRoutes('https://rpc.example', TIMEOUT_MS, fetchImpl), {
      jsonrpc: '2.0',
      id: 7,
      method: 'getBalance',
      params: ['x'],
    })

    expect(response.status).toBe(502)
    expect(await response.json()).toMatchObject({ id: 7, error: { code: -32603 } })
  })
})
