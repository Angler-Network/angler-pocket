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

function client(apiKey: string | undefined, respond: (url: string, init?: RequestInit) => Response) {
  const fetchImpl = vi.fn((input: string | URL | Request, init?: RequestInit) =>
    Promise.resolve(respond(requestUrl(input).toString(), init)),
  )
  return {
    jupiter: createJupiterClient({ baseUrl: 'https://jup.test/swap/v2/', apiKey, timeoutMs: 1000 }, fetchImpl),
    fetchImpl,
  }
}

describe('jupiter client', () => {
  it('asks for the quote with the amount in the smallest unit, and sends the key only when there is one', async () => {
    const keyed = client('secret-key', () => jsonResponse(quote))
    await keyed.jupiter.getQuote({ inputMint: 'A', outputMint: 'B', amount: 100n, slippageBps: 50 })
    const [url, init] = keyed.fetchImpl.mock.calls[0] ?? []
    expect(requestUrl(url as string).toString()).toBe(
      'https://jup.test/swap/v2/quote?inputMint=A&outputMint=B&amount=100&slippageBps=50',
    )
    expect((init?.headers as Record<string, string>)['x-api-key']).toBe('secret-key')

    const keyless = client(undefined, () => jsonResponse(quote))
    await keyless.jupiter.getQuote({ inputMint: 'A', outputMint: 'B', amount: 100n, slippageBps: 50 })
    expect(keyless.fetchImpl.mock.calls[0]?.[1]?.headers).toEqual({})
  })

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

  it('refuses a quote that breaks the schema', async () => {
    const { jupiter } = client(undefined, () => jsonResponse({ ...quote, outAmount: 'lots' }))
    await expect(jupiter.getQuote({ inputMint: 'A', outputMint: 'B', amount: 100n, slippageBps: 50 })).rejects.toThrow(
      /validation: outAmount/,
    )
  })
})
