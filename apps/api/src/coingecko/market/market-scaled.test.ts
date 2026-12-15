import { describe, expect, it, vi } from 'vitest'

import type { MintMultipliers } from '../../solana/mint-multipliers'
import type { ScaledUiAmount } from '../../solana/scaled-ui'
import { address, fixedMultipliers, jsonResponse, requestUrl, testConfig } from '../../../test-support/helpers'
import { createCoingeckoClient } from '../client'
import { createMarket } from './market'

const SPLIT_AT = 1_795_000_000
const HOUR = 3600
const MINT = address(1)
const POOL = address(2)
const split: ScaledUiAmount = { multiplier: '1', newMultiplier: '8', newMultiplierEffectiveTimestamp: SPLIT_AT }

function coingecko(price: string) {
  return vi.fn((input: Parameters<typeof fetch>[0]) => {
    const { pathname } = requestUrl(input)
    if (pathname.includes('token_price')) {
      return Promise.resolve(
        jsonResponse({
          data: {
            attributes: {
              token_prices: { [MINT]: price },
              h24_price_change_percentage: { [MINT]: '700' },
              total_reserve_in_usd: { [MINT]: '1000' },
            },
          },
        }),
      )
    }
    if (pathname.includes('tokens/multi')) {
      const data = [
        {
          attributes: { address: MINT, symbol: 'SNDKx', name: 'SanDisk xStock', volume_usd: { h24: '123456.7' } },
          relationships: { top_pools: { data: [{ id: `solana_${POOL}` }] } },
        },
      ]
      return Promise.resolve(jsonResponse({ data }))
    }
    const rows = [
      [SPLIT_AT - HOUR, 87, 87, 87, 87, 1],
      [SPLIT_AT, 700, 700, 700, 696.8, 1],
    ]
    return Promise.resolve(jsonResponse({ data: { attributes: { ohlcv_list: rows } } }))
  })
}

function marketOf(
  price: string,
  scaled: Record<string, ScaledUiAmount>,
  nowSeconds: number,
  multipliers: MintMultipliers = fixedMultipliers(scaled),
) {
  const client = createCoingeckoClient(testConfig, coingecko(price))
  return createMarket(testConfig, client, multipliers, () => nowSeconds * 1000)
}

describe('market of a Token-2022 stock', () => {
  it('reads the 24 hour volume of the token from the same answer as its pool', async () => {
    const snapshot = (await marketOf('696.8', { [MINT]: split }, SPLIT_AT + HOUR).snapshots([MINT])).get(MINT)
    expect(snapshot?.volume24hUsd).toBe(123456.7)
  })

  it('prices one UI token: the raw price divided by the multiplier in force, and keeps the raw price and the multiplier', async () => {
    const market = marketOf('696.8', { [MINT]: split }, SPLIT_AT + HOUR)
    const snapshot = (await market.snapshots([MINT])).get(MINT)
    expect(snapshot).toMatchObject({
      priceUsd: 87.1,
      rawPriceUsd: 696.8,
      multiplier: 8,
      multiplierSource: 'token-2022 scaledUiAmountConfig',
    })
    // The raw 24 hour change of +700 percent is the split, not a move.
    expect(snapshot?.change24hPct).toBeCloseTo(0, 8)
  })

  it('uses the multiplier of the instant: before the split the raw price is the price', async () => {
    const market = marketOf('87.1', { [MINT]: split }, SPLIT_AT - HOUR)
    expect((await market.snapshots([MINT])).get(MINT)).toMatchObject({ priceUsd: 87.1, multiplier: 1 })
  })

  it('divides each candle by the multiplier of its own time', async () => {
    const market = marketOf('696.8', { [MINT]: split }, SPLIT_AT + HOUR)
    const candles = await market.candles(MINT, '7d')
    expect(candles?.map(({ open, close }) => [open, close])).toEqual([
      [87, 87],
      [87.5, 87.1],
    ])
  })

  it('serves a mint without a scaled UI amount as it is', async () => {
    const market = marketOf('130.77', {}, SPLIT_AT)
    expect((await market.snapshots([MINT])).get(MINT)).toMatchObject({
      priceUsd: 130.77,
      rawPriceUsd: 130.77,
      multiplier: 1,
      multiplierSource: 'none',
      change24hPct: 700,
    })
  })

  it('serves no price and no candles of a mint whose multiplier is unknown', async () => {
    const unknown: MintMultipliers = { read: () => Promise.resolve(new Map()) }
    const market = marketOf('696.8', {}, SPLIT_AT + HOUR, unknown)
    expect((await market.snapshots([MINT])).has(MINT)).toBe(false)
    await expect(market.candles(MINT, '7d')).rejects.toThrow()
  })

  it('reads the quarter-hour candle that starts at the bell with one request, per UI token, and drops any other candle', async () => {
    const fetchMock = coingecko('696.8')
    const client = createCoingeckoClient(testConfig, fetchMock)
    const market = createMarket(testConfig, client, fixedMultipliers({ [MINT]: split }), () => (SPLIT_AT + HOUR) * 1000)
    const candles = await market.quarterHourCandle(MINT, new Date(SPLIT_AT * 1000))
    // The raw candle opens at 700 when the multiplier is 8: 87.5 per UI token. The candle of the hour before is not the bell.
    expect(candles).toEqual([{ time: SPLIT_AT, open: 87.5, high: 87.5, low: 87.5, close: 87.1, volume: 1 }])
    const request = fetchMock.mock.calls
      .map(([input]) => requestUrl(input))
      .find(({ pathname }) => pathname.includes('ohlcv'))
    expect(request?.pathname).toContain('/ohlcv/minute')
    expect(Object.fromEntries(request?.searchParams ?? [])).toMatchObject({
      aggregate: '15',
      limit: '1',
      before_timestamp: String(SPLIT_AT + 1),
    })
  })
})
