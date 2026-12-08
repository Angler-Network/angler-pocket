import { describe, expect, it, vi } from 'vitest'

import { jsonResponse, requestUrl } from '../testing'
import { createJupiterClient } from './jupiter'

const quote = {
  inputMint: 'A',
  outputMint: 'B',
  inAmount: '100',
  outAmount: '90',
  otherAmountThreshold: '89',
  slippageBps: 50,
  priceImpactPct: '0.0001',
  contextSlot: 10,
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

describe('jupiter client', () => {
  it('sends the quote back to the swap endpoint with the fields it does not read', async () => {
    const { jupiter, fetchImpl } = client(undefined, (url) =>
      url.includes('/quote') ? jsonResponse(quote) : jsonResponse({ swapTransaction: 'AQID' }),
    )
    const parsed = await jupiter.getQuote({ inputMint: 'A', outputMint: 'B', amount: 100n, slippageBps: 50 })
    expect(await jupiter.buildSwap(parsed, 'Taker')).toBe('AQID')
    const body = JSON.parse(fetchImpl.mock.calls[1]?.[1]?.body as string) as {
      quoteResponse: unknown
      taker: string
    }
    expect(body).toEqual({ quoteResponse: quote, taker: 'Taker' })
  })

  it('reads the 400 of a pair without a route as no route, and any other failure as an outage', async () => {
    const params = { inputMint: 'A', outputMint: 'B', amount: 100n, slippageBps: 50 }
    const none = client(undefined, () => jsonResponse({ error: 'No routes found' }, 400))
    await expect(none.jupiter.getQuote(params)).rejects.toMatchObject({ code: 'no_route' })
    const invalid = client(undefined, () => jsonResponse({ error: 'Invalid outputMint' }, 400))
    await expect(invalid.jupiter.getQuote(params)).rejects.toMatchObject({ name: 'UpstreamError', status: 400 })
    const down = client(undefined, () => jsonResponse({ error: 'No routes found' }, 503))
    await expect(down.jupiter.getQuote(params)).rejects.toMatchObject({ name: 'UpstreamError', status: 503 })
  })

  it('stops calling Jupiter past the cap of the whole backend and says how long to wait', async () => {
    const { jupiter, fetchImpl } = client(undefined, () => jsonResponse(quote), 2)
    const params = { inputMint: 'A', outputMint: 'B', amount: 100n, slippageBps: 50 }
    await jupiter.getQuote(params)
    await jupiter.getQuote(params)
    await expect(jupiter.getQuote(params)).rejects.toMatchObject({ code: 'busy' })
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })
})
