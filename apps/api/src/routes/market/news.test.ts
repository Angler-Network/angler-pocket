import { afterHoursFeedSchema, newsFeedSchema, solanaAddressSchema } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { createApp } from '../../app'
import { createCoingeckoMarket } from '../../coingecko'
import { createNewsDeps } from '../../wiring/news'
import { createLiveSources } from '../../wiring/live-sources'
import { WSOL_MINT } from '../../solana/constants'
import { address, jsonResponse, testConfig } from '../../../test-support/helpers'
import { newsRoutes } from './news'

const app = createApp(testConfig)

describe('news routes in demo mode', () => {
  it('serves fixture items with a named reaction on GET /news', async () => {
    const response = await app.request(`/news?mints=${WSOL_MINT}&limit=3`)
    expect(response.status).toBe(200)
    const feed = newsFeedSchema.parse(await response.json())
    expect(feed.items).toHaveLength(3)
    expect(feed.items.find((item) => item.reaction)?.reaction?.mint).toBe(WSOL_MINT)
  })

  it('serves the SOL feed on the token route for the wrapped SOL mint', async () => {
    const response = await app.request(`/tokens/${WSOL_MINT}/news?limit=2`)
    expect(response.status).toBe(200)
    expect(newsFeedSchema.parse(await response.json()).items).toHaveLength(2)
  })

  it('answers an empty feed for a mint that the demo does not know', async () => {
    const response = await app.request(`/news?mints=${address(1)}`)
    expect(newsFeedSchema.parse(await response.json()).items).toEqual([])
  })

  // A tokenized stock is not in the recorded wallet, but live mode answers for it: so does the demo, with the recorded news
  // about its company, and the symbol of the token among the coins as Angler tags them.
  it('serves the recorded news about the company of a tokenized stock on the token route', async () => {
    const feed = afterHoursFeedSchema.parse(await (await app.request('/after-hours')).json())
    const { mint, symbol } = feed.items[0]?.token ?? { mint: '', symbol: '' }
    const response = await app.request(`/tokens/${mint}/news?limit=5`)
    expect(response.status).toBe(200)
    const items = newsFeedSchema.parse(await response.json()).items
    expect(items.length).toBeGreaterThan(0)
    expect(items.every((item) => item.coins.includes(symbol))).toBe(true)
    expect(items.map((item) => item.publishedAt)).toEqual(
      items
        .map((item) => item.publishedAt)
        .sort()
        .reverse(),
    )
  })

  it('serves a wallet with more mints than the feed covers, after unknown mints use no slot', async () => {
    const unknown = Array.from({ length: 40 }, (_, i) => address(i + 1))
      .filter((mint) => solanaAddressSchema.safeParse(mint).success)
      .slice(0, testConfig.news.maxMints + 3)
    expect(unknown).toHaveLength(testConfig.news.maxMints + 3)
    const response = await app.request(`/news?mints=${unknown.join(',')},${WSOL_MINT}&limit=2`)
    expect(response.status).toBe(200)
    expect(newsFeedSchema.parse(await response.json()).items).toHaveLength(2)
  })

  it('rejects a missing, malformed or too long mints list', async () => {
    const tooMany = Array.from({ length: testConfig.portfolio.maxTokens + 1 }, (_, i) => address(i + 1)).join(',')
    expect((await app.request('/news')).status).toBe(400)
    expect((await app.request(`/news?mints=${WSOL_MINT},x$`)).status).toBe(400)
    expect((await app.request('/news?mints=SOL')).status).toBe(400)
    expect((await app.request(`/news?mints=${tooMany}`)).status).toBe(400)
    expect((await app.request(`/news?mints=${WSOL_MINT}&limit=500`)).status).toBe(400)
  })

  it('answers 400 for a bad mint and 404 for a mint that the token directory does not know', async () => {
    expect((await app.request('/tokens/not-a-mint/news')).status).toBe(400)
    expect((await app.request(`/tokens/${address(1)}/news`)).status).toBe(404)
  })
})

describe('news routes in live mode', () => {
  it('answers 502 with a code, not a 500, when Coingecko fails', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const live = { ...testConfig, demo: false, angler: { baseUrl: 'https://angler.test', apiKey: 'k' } }
    const down = () => Promise.resolve(jsonResponse({}, 401))
    const deps = createNewsDeps(live, createCoingeckoMarket(live, down), createLiveSources(live, down))
    const response = await newsRoutes(live, deps).request(`/tokens/${address(1)}/news`)
    expect(response.status).toBe(502)
    expect(await response.json()).toEqual({ error: 'upstream_unavailable' })
    warn.mockRestore()
  })
})
