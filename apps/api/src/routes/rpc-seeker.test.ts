import { getPrimarySkrDomain, getSkrDomains } from '@solana-mobile/skr-domain'
import { hasSeekerGenesisToken } from '@solana-mobile/skr-genesis-token'
import { createSolanaRpc, type Address } from '@solana/kit'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { rpcRoutes } from './rpc'

const OWNER = '11111111111111111111111111111111' as Address
const CONTEXT = { slot: 1 }

// An empty wallet: no name accounts, no Token-2022 accounts, no mint.
const upstreamResults: Record<string, unknown> = {
  getProgramAccounts: [],
  getMultipleAccounts: { context: CONTEXT, value: [] },
  getTokenAccountsByOwner: { context: CONTEXT, value: [] },
  getAccountInfo: { context: CONTEXT, value: null },
}

/** The app's own client, `createSolanaRpc(url)`, pointed at the proxy; the proxy's upstream is a stub. */
function seekerRpc() {
  const seen: string[] = []
  const upstream: typeof fetch = (_input, init) => {
    const request = JSON.parse(init?.body as string) as { id: number; method: string }
    seen.push(request.method)
    return Promise.resolve(Response.json({ jsonrpc: '2.0', id: request.id, result: upstreamResults[request.method] }))
  }
  const proxy = rpcRoutes('https://rpc.example', 1000, upstream)
  vi.stubGlobal('fetch', (_input: unknown, init?: RequestInit) =>
    proxy.request('/rpc', { method: 'POST', body: init?.body as string }),
  )
  return { rpc: createSolanaRpc('http://api.test/rpc'), seen }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

// The app reads the .skr domain and the Genesis Token through POST /rpc. A library update that starts to use
// another method, or an unfiltered program scan, must fail here and not on a device.
describe('rpc proxy with the Seeker libraries', () => {
  it('lets the primary .skr domain lookup through', async () => {
    const { rpc, seen } = seekerRpc()
    await expect(getPrimarySkrDomain(rpc, OWNER)).resolves.toBeNull()
    expect(seen).toContain('getAccountInfo')
  })

  it('lets the filtered scan for the .skr names of a wallet through', async () => {
    const { rpc, seen } = seekerRpc()
    await expect(getSkrDomains(rpc, OWNER)).resolves.toEqual([])
    expect(seen).toContain('getProgramAccounts')
  })

  it('lets the Genesis Token lookup through', async () => {
    const { rpc, seen } = seekerRpc()
    await expect(hasSeekerGenesisToken(rpc, OWNER)).resolves.toBe(false)
    expect(seen).toContain('getTokenAccountsByOwner')
  })
})
