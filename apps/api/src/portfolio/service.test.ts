import { describe, expect, it, vi } from 'vitest'

import { createCoingeckoClient, MAX_ADDRESSES_PER_REQUEST } from '../coingecko/client'
import { createMarket } from '../coingecko/market/market'
import { createBalanceReader } from '../solana/balances'
import { SKR_MINT } from '../solana/constants'
import { address, fixedMultipliers, jsonResponse, requestUrl, testConfig } from '../../test-support/helpers'
import { UpstreamError } from '../core/upstream'
import type { Fetch } from '../core/upstream'
import { createPortfolioService } from './service'

type Account = { mint: string; amount: string }

function tokenAccount({ mint, amount }: Account) {
  return { account: { data: { parsed: { info: { mint, tokenAmount: { uiAmountString: amount } } } } } }
}

function pricesBody(mints: string[]) {
  const byMint = (value: string) => Object.fromEntries(mints.map((mint) => [mint, value]))
  return { data: { attributes: { token_prices: byMint('3'), total_reserve_in_usd: byMint('1000000') } } }
}

function infosBody(mints: string[]) {
  return { data: mints.map((mint) => ({ attributes: { address: mint, name: 'Token', symbol: 'TKN' } })) }
}

type Harness = { fetchImpl: Fetch; pricedRequests: () => string[][] }

function upstreams(
  accounts: Account[],
  coingecko: (mints: string[]) => Response | undefined = () => undefined,
): Harness {
  const priced: string[][] = []
  const fetchImpl: Fetch = (input, init) => {
    const url = requestUrl(input)
    if (url.host === new URL(testConfig.solanaRpcUrl).host) {
      const { method, params } = JSON.parse(typeof init?.body === 'string' ? init.body : '') as {
        method: string
        params: [string, { programId?: string }]
      }
      if (method === 'getBalance') return Promise.resolve(jsonResponse({ result: { value: 0 } }))
      const value = params[1].programId?.startsWith('Tokenkeg') ? accounts.map(tokenAccount) : []
      return Promise.resolve(jsonResponse({ result: { value } }))
    }
    const mints = (url.pathname.split('/').at(-1) ?? '').split(',')
    if (url.pathname.includes('token_price')) priced.push(mints)
    const failure = coingecko(mints)
    if (failure) return Promise.resolve(failure)
    return Promise.resolve(jsonResponse(url.pathname.includes('token_price') ? pricesBody(mints) : infosBody(mints)))
  }
  return { fetchImpl, pricedRequests: () => priced }
}

function serviceOver({ fetchImpl }: Harness, config = testConfig, multipliers = fixedMultipliers()) {
  const client = createCoingeckoClient(config, fetchImpl)
  const reader = createBalanceReader({ url: config.solanaRpcUrl, timeoutMs: config.upstreamTimeoutMs }, fetchImpl)
  return createPortfolioService(config, reader, createMarket(config, client, multipliers))
}

const wallet = address(500)
const held = (n: number): Account[] => Array.from({ length: n }, (_, i) => ({ mint: address(i + 1), amount: '10' }))

describe('portfolio service', () => {
  it('fails when a key is set and no token could be priced', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const service = serviceOver(upstreams(held(2), () => jsonResponse({}, 429)))
    await expect(service.get(wallet)).rejects.toBeInstanceOf(UpstreamError)
    warn.mockRestore()
  })

  it('returns unpriced holdings without a key, as designed', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const config = { ...testConfig, coingecko: { ...testConfig.coingecko, apiKey: undefined } }
    const portfolio = await serviceOver(
      upstreams(held(2), () => jsonResponse({}, 401)),
      config,
    ).get(wallet)
    expect(portfolio.holdings).toHaveLength(2)
    expect(portfolio.holdings[0]?.priceUsd).toBeNull()
    warn.mockRestore()
  })

  it('does not cache a portfolio whose pricing was incomplete', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const accounts = held(MAX_ADDRESSES_PER_REQUEST + 1)
    const failing = accounts[0]?.mint ?? ''
    let fail = true
    const harness = upstreams(accounts, (mints) =>
      fail && mints.includes(failing) ? jsonResponse({}, 429) : undefined,
    )
    const service = serviceOver(harness)

    const degraded = await service.get(wallet)
    expect(degraded.holdings.some((h) => h.priceUsd === null)).toBe(true)

    fail = false
    const recovered = await service.get(wallet)
    expect(recovered.holdings.every((h) => h.priceUsd !== null)).toBe(true)
    warn.mockRestore()
  })

  it('prices only tokens with a balance and at most the configured number', async () => {
    const accounts = [...held(5), { mint: address(90), amount: '0' }]
    const harness = upstreams(accounts)
    const config = { ...testConfig, portfolio: { ...testConfig.portfolio, maxTokens: 3 } }
    const portfolio = await serviceOver(harness, config).get(wallet)
    const priced = harness.pricedRequests().flat()
    expect(priced).toHaveLength(3)
    expect(priced).not.toContain(address(90))
    expect(portfolio.holdings).toHaveLength(3)
  })

  it('keeps SKR when the cap cuts the list, even as the last token', async () => {
    const accounts = [...held(5), { mint: SKR_MINT, amount: '10' }]
    const harness = upstreams(accounts)
    const config = { ...testConfig, portfolio: { ...testConfig.portfolio, maxTokens: 3 } }
    const portfolio = await serviceOver(harness, config).get(wallet)
    expect(harness.pricedRequests().flat()).toContain(SKR_MINT)
    expect(portfolio.holdings.map((h) => h.mint)).toContain(SKR_MINT)
  })

  it('values a scaled stock as its UI amount times the price per UI token, and leaves the amount as the node gave it', async () => {
    const [stock, plain] = [address(1), address(2)] as [string, string]
    const split = { multiplier: '1', newMultiplier: '8', newMultiplierEffectiveTimestamp: 0 }
    const accounts = [
      { mint: stock, amount: '10' },
      { mint: plain, amount: '10' },
    ]
    const portfolio = await serviceOver(upstreams(accounts), testConfig, fixedMultipliers({ [stock]: split })).get(
      wallet,
    )
    const byMint = new Map(portfolio.holdings.map((holding) => [holding.mint, holding]))
    // The raw price of every token is 3: one UI token of the stock costs 3 / 8.
    expect(byMint.get(stock)).toMatchObject({ amount: 10, priceUsd: 0.375, valueUsd: 3.75 })
    expect(byMint.get(plain)).toMatchObject({ amount: 10, priceUsd: 3, valueUsd: 30 })
    expect(portfolio.totalValueUsd).toBeCloseTo(33.75, 10)
  })

  it('merges identical concurrent requests into one set of upstream calls', async () => {
    const harness = upstreams(held(3))
    const service = serviceOver(harness)
    const results = await Promise.all(Array.from({ length: 5 }, () => service.get(wallet)))
    expect(harness.pricedRequests()).toHaveLength(1)
    expect(new Set(results.map((portfolio) => portfolio.updatedAt)).size).toBe(1)
  })

  it('merges concurrent pricing of overlapping wallets per token', async () => {
    const harness = upstreams(held(3))
    const config = testConfig
    const client = createCoingeckoClient(config, harness.fetchImpl)
    const market = createMarket(config, client, fixedMultipliers())
    const mints = held(3).map((account) => account.mint)
    await Promise.all([market.snapshots(mints), market.snapshots(mints.slice(1))])
    expect(harness.pricedRequests()).toHaveLength(1)
  })
})
