import { describe, expect, it, vi } from 'vitest'

import { jsonResponse, testConfig } from '../../test-support/helpers'
import { createLiveSources } from '../wiring/live-sources'
import { UpstreamError, type Fetch } from '../core/upstream'
import { createStablecoinMints } from './stablecoins'

const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
const USDT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB'
const JUP = 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'
const TTL_MS = testConfig.stablecoins.ttlSeconds * 1000

const coin = (id: string) => ({ id, symbol: id, name: id, image: null })
type Coin = ReturnType<typeof coin>

function clientOf(categoryCoins: (category: string) => Promise<Coin[]>) {
  return {
    categoryCoins: vi.fn(categoryCoins),
    // JUP is a coin that is not in the category, and `no-solana` has no Solana mint.
    solanaMints: vi.fn(() =>
      Promise.resolve(
        new Map([
          ['usd-coin', USDC],
          ['tether', USDT],
          ['jupiter', JUP],
        ]),
      ),
    ),
  }
}
const stablecoinList = () => Promise.resolve([coin('usd-coin'), coin('tether'), coin('no-solana')])

describe('stablecoin mints from the Coingecko categories', () => {
  it('flags the Solana mint of every coin in the category, and no other token', async () => {
    const stablecoins = createStablecoinMints(testConfig, clientOf(stablecoinList))
    expect(await stablecoins.has(USDC)).toBe(true)
    expect(await stablecoins.has(USDT)).toBe(true)
    expect(await stablecoins.has(JUP)).toBe(false)
  })

  it('reads once for many questions, serves the old set while it reads again after the time', async () => {
    let now = 0
    const client = clientOf(stablecoinList)
    const stablecoins = createStablecoinMints(testConfig, client, () => now)
    await Promise.all([stablecoins.has(USDC), stablecoins.has(JUP), stablecoins.has(USDT)])
    expect(client.categoryCoins).toHaveBeenCalledTimes(1)

    now = TTL_MS + 1
    expect(await stablecoins.has(USDC)).toBe(true)
    await vi.waitFor(() => {
      expect(client.categoryCoins).toHaveBeenCalledTimes(2)
    })
  })

  // What the user sees: with Coingecko down at the time of a refresh, the stablecoins stay flagged and the news of any
  // other token still shows. An empty answer is a failed read, so it never replaces a good set.
  it.each([
    [
      'Coingecko answers an error',
      () => Promise.reject(new UpstreamError('coingecko', 'coingecko responded 503', 503)),
    ],
    ['the category has no coin any more', () => Promise.resolve([])],
  ])('keeps the last set when %s at the refresh, and tries again only after the time', async (_name, failing) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    let now = 0
    let fail = false
    const client = clientOf(() => (fail ? failing() : stablecoinList()))
    const stablecoins = createStablecoinMints(testConfig, client, () => now)
    expect(await stablecoins.has(USDC)).toBe(true)

    fail = true
    now = TTL_MS + 1
    await stablecoins.has(USDC)
    await vi.waitFor(() => {
      expect(client.categoryCoins).toHaveBeenCalledTimes(2)
    })
    expect(await stablecoins.has(USDC)).toBe(true)
    expect(await stablecoins.has(JUP)).toBe(false)

    now += TTL_MS - 1000
    await stablecoins.has(USDC)
    expect(client.categoryCoins).toHaveBeenCalledTimes(2)
    vi.restoreAllMocks()
  })

  it('warns about a category with no coin, and has no set to serve when the first read is empty', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const stablecoins = createStablecoinMints(
      testConfig,
      clientOf(() => Promise.resolve([])),
    )
    await expect(stablecoins.has(USDC)).rejects.toThrow(UpstreamError)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('stablecoins has no coin'))
    vi.restoreAllMocks()
  })
})

describe('the live sources', () => {
  it('read the list of Solana mints once for the ticker map and the stablecoin set together', async () => {
    const calls: string[] = []
    const fetchImpl: Fetch = (input) => {
      const url = new URL(input instanceof Request ? input.url : input)
      calls.push(url.pathname)
      if (url.pathname.endsWith('/coins/list')) {
        return Promise.resolve(jsonResponse([{ id: 'usd-coin', platforms: { solana: USDC } }]))
      }
      return Promise.resolve(jsonResponse([]))
    }
    const sources = createLiveSources(testConfig, fetchImpl)
    await Promise.all([sources.tickerMap.get(), sources.stablecoins.has(USDC).catch(() => false)])
    expect(calls.filter((path) => path.endsWith('/coins/list'))).toHaveLength(1)
  })
})
