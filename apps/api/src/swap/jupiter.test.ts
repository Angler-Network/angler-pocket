import { describe, expect, it, vi } from 'vitest'

import { jsonResponse, requestUrl } from '../../test-support/helpers'
import { createJupiterClient } from './jupiter'

const order = {
  router: 'metis',
  transaction: 'AQID',
  inputMint: 'A',
  outputMint: 'B',
  inAmount: '100',
  outAmount: '90',
  otherAmountThreshold: '89',
  slippageBps: 50,
  priceImpactPct: '0.0001',
  routePlan: [{ swapInfo: { label: 'Raydium', ammKey: 'x' }, bps: 10000 }],
  swapUsdValue: '1.5',
}

function client(
  apiKey: string | undefined,
  respond: (url: string, init?: RequestInit) => Response,
  maxCallsPerMinute = 100,
) {
  const fetchImpl = vi.fn((input: string | URL | Request, init?: RequestInit) =>
    Promise.resolve(respond(requestUrl(input).toString(), init)),
  )
  return {
    jupiter: createJupiterClient(
      { baseUrl: 'https://jup.test/swap/v2/', apiKey, timeoutMs: 1000, maxCallsPerMinute },
      fetchImpl,
    ),
    fetchImpl,
  }
}

const params = { inputMint: 'A', outputMint: 'B', amount: 100n, slippageBps: 50, taker: 'Taker' }

describe('jupiter client', () => {
  it('asks for the order of the wallet from the routers that leave it as the only signer', async () => {
    const { jupiter, fetchImpl } = client(undefined, () => jsonResponse(order))
    const result = await jupiter.getOrder({ ...params, taker: 'Taker' })
    expect(result.transaction).toBe('AQID')
    const url = new URL(fetchImpl.mock.calls[0]?.[0] as string)
    expect(url.pathname).toBe('/swap/v2/order')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      inputMint: 'A',
      outputMint: 'B',
      amount: '100',
      slippageBps: '50',
      taker: 'Taker',
      excludeRouters: 'jupiterz',
    })
  })

  it('reads the 400 of a pair without a route as no route, and any other failure as an outage', async () => {
    const none = client(undefined, () => jsonResponse({ error: 'No routes found' }, 400))
    await expect(none.jupiter.getOrder(params)).rejects.toMatchObject({ code: 'no_route' })
    const tooLarge = client(undefined, () => jsonResponse({ error: 'Failed to get quotes' }, 400))
    await expect(tooLarge.jupiter.getOrder(params)).rejects.toMatchObject({ code: 'no_route' })
    const invalid = client(undefined, () => jsonResponse({ error: 'Invalid outputMint' }, 400))
    await expect(invalid.jupiter.getOrder(params)).rejects.toMatchObject({ name: 'UpstreamError', status: 400 })
    const down = client(undefined, () => jsonResponse({ error: 'No routes found' }, 503))
    await expect(down.jupiter.getOrder(params)).rejects.toMatchObject({ name: 'UpstreamError', status: 503 })
  })

  it('stops calling Jupiter past the cap of the whole backend and says how long to wait', async () => {
    const { jupiter, fetchImpl } = client(undefined, () => jsonResponse(order), 2)
    await jupiter.getOrder(params)
    await jupiter.getOrder(params)
    await expect(jupiter.getOrder(params)).rejects.toMatchObject({ code: 'busy' })
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })
})
