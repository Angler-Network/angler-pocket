import { readFileSync } from 'node:fs'

import { address } from '@solana/kit'

import { afterHoursFixtureSchema } from '../src/demo/after-hours'
import { loadDataset } from '../src/demo/load'
import { fixturesDir } from '../src/demo/schema'
import { OHLCV_QUERIES } from '../src/coingecko/timeframes'
import { LAMPORTS_PER_SOL, TOKEN_PROGRAM_IDS, WSOL_MINT } from '../src/solana/constants'
import { secSpelling } from '../src/sec/client'
import { orderTransaction } from './swap-transactions'
import { jsonResponse, requestUrl, testConfig } from './helpers'
import type { Fetch } from '../src/core/upstream'
import type { TokenSnapshot } from '../src/core/token-types'

const MAX_AFTER_HOURS_PAGE = 200

/**
 * The upstreams of live mode (Coingecko, Angler, the Solana RPC and the SEC), answered from the recorded fixtures: a
 * `fetch` for the boundary of the API, so a route runs its live code against the same data as the demo.
 */
export function recordedUpstreams(dir: string = fixturesDir): Fetch {
  const data = loadDataset(dir)
  const afterHours = afterHoursFixtureSchema.parse(JSON.parse(readFileSync(`${dir}after-hours.json`, 'utf8')))

  const snapshots = new Map<string, TokenSnapshot>([
    ...data.snapshots,
    ...afterHours.snapshots.map((snapshot) => [snapshot.mint, snapshot] as const),
  ])
  // The stablecoins of the recording are the coins of the stablecoin category of Coingecko.
  const recordedStablecoins = data.tokens.filter((token) => token.stablecoin)
  const hourlyCandles = new Map(Object.entries(afterHours.candles))
  const mintOfPool = new Map([...snapshots.values()].map((s) => [s.topPoolAddress, s.mint]))

  const known = (mints: string[]) => mints.filter((mint) => snapshots.has(mint))
  // Coingecko sends numbers as strings, and an unknown value as null (a price) or as an empty string (the others).
  const fromSnapshots = (mints: string[], field: (s: TokenSnapshot) => number | null, unknown: null | '') =>
    Object.fromEntries(
      known(mints).map((mint) => {
        const value = field(snapshots.get(mint) as TokenSnapshot)
        return [mint, value === null ? unknown : String(value)]
      }),
    )

  function coingecko(url: URL): Response {
    const path = url.pathname.replace('/api/v3', '')
    const last = decodeURIComponent(path.split('/').at(-1) ?? '')
    const mints = last.split(',')
    if (path.includes('/token_price/')) {
      return jsonResponse({
        data: {
          attributes: {
            token_prices: fromSnapshots(mints, (s) => s.priceUsd, null),
            h24_price_change_percentage: fromSnapshots(mints, (s) => s.change24hPct, ''),
            total_reserve_in_usd: fromSnapshots(mints, (s) => s.reserveUsd, ''),
          },
        },
      })
    }
    if (path.includes('/tokens/multi/')) {
      return jsonResponse({
        data: known(mints).map((mint) => {
          const s = snapshots.get(mint) as TokenSnapshot
          return {
            attributes: { address: mint, name: s.name, symbol: s.symbol, image_url: s.logoUrl },
            relationships: { top_pools: { data: s.topPoolAddress ? [{ id: `solana_${s.topPoolAddress}` }] : [] } },
          }
        }),
        included: known(mints).flatMap((mint) => {
          const s = snapshots.get(mint) as TokenSnapshot
          if (!s.topPoolAddress) return []
          const reserve = s.topPoolReserveUsd === null ? '' : String(s.topPoolReserveUsd)
          return [{ id: `solana_${s.topPoolAddress}`, attributes: { reserve_in_usd: reserve } }]
        }),
      })
    }
    if (path.includes('/ohlcv/')) {
      const [, pool = ''] = /\/pools\/([^/]+)\/ohlcv\//.exec(path) ?? []
      const mint = mintOfPool.get(pool) ?? ''
      const unit = path.split('/').at(-1)
      const aggregate = Number(url.searchParams.get('aggregate'))
      const timeframe = Object.entries(OHLCV_QUERIES).find(([, q]) => q.unit === unit && q.aggregate === aggregate)?.[0]
      const recorded = data.candles.get(mint)?.get(timeframe as '24h')?.candles
      const rows = recorded ?? (timeframe === '7d' ? hourlyCandles.get(mint) : undefined)
      return rows ? jsonResponse({ data: { attributes: { ohlcv_list: rows } } }) : jsonResponse({}, 404)
    }
    if (path === '/coins/markets') {
      const category = url.searchParams.get('category')
      const rows =
        category === 'tokenized-stock'
          ? afterHours.tokens.map((row) => ({ id: row.mint, symbol: row.symbol, name: row.name, image: row.logoUrl }))
          : category === testConfig.stablecoins.categories[0]
            ? recordedStablecoins.map((token) => ({
                id: token.mint,
                symbol: token.symbol,
                name: token.name,
                image: null,
              }))
            : []
      return jsonResponse(rows)
    }
    // The recording has no all-venue price: every stock is listed and none has a tokenized market.
    if (path === '/rwas/list') {
      return jsonResponse(
        [...new Set(afterHours.tokens.map((row) => row.ticker))].map((ticker) => ({
          id: `rwa-${ticker.toLowerCase()}`,
          symbol: ticker.toLowerCase(),
          asset_type: 'stock',
        })),
      )
    }
    if (path === '/rwas/markets') return jsonResponse([])
    if (path === '/coins/list') {
      const listed = [...afterHours.tokens, ...recordedStablecoins]
      return jsonResponse(listed.map((row) => ({ id: row.mint, platforms: { solana: row.mint } })))
    }
    return jsonResponse({}, 404)
  }

  function angler(url: URL): Response {
    const coin = url.searchParams.get('coin')
    if (coin === null) {
      return jsonResponse({ items: afterHours.news.slice(0, MAX_AFTER_HOURS_PAGE), next_cursor: null })
    }
    const items = data.news
      .filter((item) => item.coins?.includes(coin))
      .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
      .slice(0, Number(url.searchParams.get('limit')))
    // The items of the recording are the ones that the demo shows, so each coin of an item is tagged as a sure one.
    const tagged = items.map((item) => ({
      ...item,
      entities: (item.coins ?? []).map((symbol) => ({ type: 'coin', symbol, confidence: 1 })),
    }))
    return jsonResponse({ items: tagged, next_cursor: null })
  }

  // The quote token of the swap has 6 decimals and every stock token 8, as USDC and the xStocks do.
  const decimalsOf = (mint: string) => (mint === testConfig.swap.quoteMint ? 6 : 8)
  const OUT_PER_IN = 3n

  function jupiter(url: URL): Response {
    const amount = BigInt(url.searchParams.get('amount') ?? '0')
    const out = (amount * OUT_PER_IN).toString()
    return jsonResponse({
      router: 'metis',
      inputMint: url.searchParams.get('inputMint'),
      outputMint: url.searchParams.get('outputMint'),
      inAmount: amount.toString(),
      outAmount: out,
      otherAmountThreshold: out,
      slippageBps: Number(url.searchParams.get('slippageBps')),
      priceImpactPct: '0.001',
      routePlan: [{ swapInfo: { label: 'Recorded route' } }],
      transaction: orderTransaction({ taker: address(url.searchParams.get('taker') ?? '') }),
    })
  }

  function rpc(body: { method: string; params?: unknown[] }): Response {
    if (body.method === 'getMultipleAccounts') {
      // The prices and candles of the recording are per UI token already, so no mint of it is scaled again.
      const mints = body.params?.[0] as string[]
      return jsonResponse({
        result: { value: mints.map(() => ({ data: { parsed: { type: 'mint', info: { extensions: [] } } } })) },
      })
    }
    // What the swap asks of the chain before it hands a transaction to the wallet.
    if (body.method === 'simulateTransaction') {
      return jsonResponse({
        result: {
          context: { slot: 1 },
          value: { err: null, logs: [], unitsConsumed: 120_000, loadedAccountsDataSize: 200_000 },
        },
      })
    }
    if (body.method === 'getRecentPrioritizationFees') {
      return jsonResponse({ result: [{ slot: 1, prioritizationFee: 40_000 }] })
    }
    if (body.method === 'getAccountInfo') {
      const mint = String(body.params?.[0])
      return jsonResponse({
        result: { value: { data: { parsed: { type: 'mint', info: { decimals: decimalsOf(mint), extensions: [] } } } } },
      })
    }
    const balances = data.wallet?.balances ?? []
    if (body.method === 'getBalance') {
      const sol = balances.find((balance) => balance.mint === WSOL_MINT)?.amount ?? 0
      return jsonResponse({ result: { value: Math.round(sol * LAMPORTS_PER_SOL) } })
    }
    const value = balances
      .filter((balance) => balance.mint !== WSOL_MINT)
      .map(({ mint, amount }) => ({
        account: { data: { parsed: { info: { mint, tokenAmount: { uiAmountString: String(amount) } } } } },
      }))
    // The tokens are all in the first token program; the second one holds none.
    return jsonResponse({ result: { value } })
  }

  return async (input, init) => {
    const url = requestUrl(input)
    if (url.hostname === 'coingecko.test') return coingecko(url)
    if (url.hostname === 'angler.test') return angler(url)
    if (url.hostname === 'jupiter.test') {
      return jupiter(url)
    }
    if (url.hostname === 'www.sec.gov') {
      const tickers = afterHours.usListed.map((ticker, i) => [
        String(i),
        { cik_str: i + 1, ticker: secSpelling(ticker), title: ticker },
      ])
      return jsonResponse(Object.fromEntries(tickers))
    }
    if (url.hostname === 'rpc.test') {
      const body = JSON.parse(typeof init?.body === 'string' ? init.body : '{}') as {
        method: string
        params: unknown[]
      }
      const program = (body.params[1] as { programId?: string } | undefined)?.programId
      return program === TOKEN_PROGRAM_IDS[1] ? jsonResponse({ result: { value: [] } }) : rpc(body)
    }
    return Promise.resolve(jsonResponse({}, 404))
  }
}
