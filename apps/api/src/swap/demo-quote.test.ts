import { describe, expect, it } from 'vitest'

import { fixturesDir } from '../demo/schema'
import { testConfig } from '../../test-support/helpers'
import { createDemoSwapService } from './demo-quote'

import { readFileSync } from 'node:fs'

const USDC = testConfig.swap.quoteMint
const fixture = JSON.parse(readFileSync(`${fixturesDir}after-hours.json`, 'utf8')) as {
  snapshots: { mint: string; priceUsd: number | null }[]
}
const priced = fixture.snapshots.find((snapshot) => snapshot.priceUsd !== null)
const unpriced = fixture.snapshots.find((snapshot) => snapshot.priceUsd === null)

describe('the swap in demo mode', () => {
  const swap = createDemoSwapService(testConfig.swap)
  const request = (mint: string, side: 'buy' | 'sell', amount: string) => ({
    taker: '11111111111111111111111111111111',
    mint,
    side,
    amount,
  })

  it('quotes at the recorded price and hands the wallet no transaction at all', async () => {
    const price = priced?.priceUsd ?? 0
    const buy = await swap(request(priced?.mint ?? '', 'buy', '10'))
    expect(buy.transaction).toBeNull()
    expect(buy.quote).toMatchObject({
      spendMint: USDC,
      spendAmount: 10,
      receiveMint: priced?.mint,
      route: ['Recorded price'],
      priceImpactPct: null,
      highPriceImpact: false,
    })
    expect(buy.quote.receiveAmount).toBeCloseTo(10 / price, 8)

    const sell = await swap(request(priced?.mint ?? '', 'sell', '2'))
    expect(sell.transaction).toBeNull()
    expect(sell.quote.receiveAmount).toBeCloseTo(2 * price, 8)
  })

  it.each([
    ['a token that is not a listed stock', USDC, 'invalid_swap'],
    ['a token the recording does not list', '11111111111111111111111111111111', 'unsupported_mint'],
    ['a stock the recording has no price for', unpriced?.mint ?? '', 'no_route'],
  ])('refuses %s', async (_name, mint, code) => {
    await expect(swap(request(mint, 'buy', '10'))).rejects.toMatchObject({ code })
  })
})
