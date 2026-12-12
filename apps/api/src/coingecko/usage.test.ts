import { afterEach, describe, expect, it, vi } from 'vitest'

import { createCallCounter, startUsageLog, withOrigin } from './usage'

const MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const OTHER = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB'

afterEach(() => {
  vi.useRealTimers()
})

describe('the Coingecko call counter', () => {
  it('counts a call for the route that caused it, however late it runs, and for no route when none did', async () => {
    const counter = createCallCounter()
    await withOrigin('GET /news', async () => {
      await Promise.resolve()
      counter.record(`/onchain/networks/solana/tokens/multi/${MINT},${OTHER}`)
    })
    await withOrigin('ticker-map', () => {
      counter.record('/coins/list')
      counter.record('/coins/list')
      return Promise.resolve()
    })
    counter.record('/coins/markets')
    counter.record('/rwas/nvidia/tickers')
    counter.record('/rwas/broadcom/tickers')

    const taken = counter.take()
    expect(taken.total).toBe(6)
    expect(Object.fromEntries(taken.byOrigin)).toEqual({ 'GET /news': 1, 'ticker-map': 2, other: 3 })
    expect(Object.fromEntries(taken.byEndpoint)).toMatchObject({
      '/onchain/networks/solana/tokens/multi/:address': 1,
      '/coins/list': 2,
      '/rwas/:id/tickers': 2,
    })
    expect(counter.take().total).toBe(0)
  })
})

describe('the usage log', () => {
  it('writes one line with the counts for a period with calls, nothing for an idle one, and no address', () => {
    vi.useFakeTimers()
    const counter = createCallCounter()
    const lines: string[] = []
    const stop = startUsageLog(counter, 60, (line) => lines.push(line))

    withOrigin(`GET /tokens/:address/news`, () => {
      counter.record(`/onchain/networks/solana/tokens/multi/${MINT}`)
    })
    vi.advanceTimersByTime(60_000)
    vi.advanceTimersByTime(60_000)
    stop()

    expect(lines).toEqual([
      'coingecko calls in 60s: 1 | by origin: GET /tokens/:address/news=1 | by endpoint: /onchain/networks/solana/tokens/multi/:address=1',
    ])
    expect(lines.join('')).not.toContain(MINT)
  })
})
