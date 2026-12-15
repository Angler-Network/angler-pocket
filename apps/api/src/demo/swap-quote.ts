import { readFileSync } from 'node:fs'

import type { SwapResponse } from '@angler-pocket/shared'

import { AFTER_HOURS_FIXTURE, afterHoursFixtureSchema } from './after-hours'
import type { Config } from '../core/config'
import { fixturesDir } from './schema'
import { SwapRefused } from '../swap/refused'
import type { SwapService } from '../swap/service'

const BPS = 10_000

/**
 * The swap in demo mode: a quote at the recorded price of the stock, and no transaction. A demo never hands a wallet something
 * to sign, so it asks neither Jupiter nor the chain, and nobody can spend real money by pressing Confirm. The price is the
 * recorded one per UI token (already divided by the multiplier), so the quote reads like the price in the feed.
 */
export function createDemoSwapService(settings: Config['swap'], dir: string = fixturesDir): SwapService {
  const fixture = afterHoursFixtureSchema.parse(JSON.parse(readFileSync(`${dir}/${AFTER_HOURS_FIXTURE}`, 'utf8')))
  const prices = new Map(fixture.snapshots.map((snapshot) => [snapshot.mint, snapshot.priceUsd]))
  const listed = new Set(fixture.tokens.map((token) => token.mint))

  return function swap({ amount, mint, side }): Promise<SwapResponse> {
    const { quoteMint, quoteTtlSeconds, slippageBps } = settings
    if (mint === quoteMint) return Promise.reject(new SwapRefused('invalid_swap'))
    if (!listed.has(mint)) return Promise.reject(new SwapRefused('unsupported_mint'))
    const price = prices.get(mint)
    const spend = Number(amount)
    if (price === null || price === undefined) return Promise.reject(new SwapRefused('no_route'))
    if (!(spend > 0)) return Promise.reject(new SwapRefused('invalid_swap'))
    const receive = side === 'buy' ? spend / price : spend * price
    return Promise.resolve({
      quote: {
        spendMint: side === 'buy' ? quoteMint : mint,
        receiveMint: side === 'buy' ? mint : quoteMint,
        spendAmount: spend,
        receiveAmount: receive,
        minReceiveAmount: (receive * (BPS - slippageBps)) / BPS,
        slippageBps,
        priceImpactPct: null,
        highPriceImpact: false,
        route: ['Recorded price'],
      },
      transaction: null,
      ttlSeconds: quoteTtlSeconds,
      minContextSlot: 0,
    })
  }
}
