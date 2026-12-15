import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import {
  afterHoursFeedSchema,
  alertsSchema,
  boardSchema,
  APP_ICON_PATH,
  ASSET_LINKS_PATH,
  earningsEventsSchema,
  firstPublicationSchema,
  healthSchema,
  nextOpenSchema,
  newsFeedSchema,
  ohlcvCandleSchema,
  portfolioSchema,
  smartWalletsSchema,
  stockSearchSchema,
  stockSchema,
  stockVenuesResponseSchema,
  stockVersionsSchema,
  versionComparisonSchema,
  walletActivitySchema,
} from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { createApp } from '../src/app'
import { testConfig } from '../test-support/helpers'

/**
 * The API as someone trying it runs it: started with no keys (demo mode) and asked over HTTP. `API_URL` is the running server;
 * CI starts the image of apps/api/Dockerfile. The answers are what is checked; the code of the API is read only for its
 * list of routes, so that a route cannot ship without a probe here.
 */
const API_URL = process.env.API_URL ?? 'http://127.0.0.1:8787'
const API_IMAGE = process.env.API_IMAGE ?? 'angler-pocket-api'
const ENV_EXAMPLE = resolve(import.meta.dirname, '..', '.env.example')
// The tickers of the recorded earnings events: the demo answers for these, so a new recording needs no change here.
const EARNINGS_TICKERS = (
  JSON.parse(readFileSync(resolve(import.meta.dirname, '..', 'fixtures', 'earnings.json'), 'utf8')) as {
    companies: { ticker: string }[]
  }
).companies.map((company) => company.ticker)
const WALLET = '11111111111111111111111111111111'
const WSOL_MINT = 'So11111111111111111111111111111111111111112'
const LONG_AGO = '2020-01-01T00:00:00.000Z'

async function get(path: string): Promise<unknown> {
  const response = await fetch(`${API_URL}${path}`)
  expect(response.status, path).toBe(200)
  return response.json()
}

async function post(path: string, body: unknown): Promise<Response> {
  return fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

// Every route of the app and the test below that asks it. A route that is not here fails `every route has a probe`.
const PROBED_ROUTES = new Set([
  'GET /health',
  'GET /',
  'GET /openapi.json',
  'GET /llms.txt',
  'GET /stocks/:ticker',
  'GET /.well-known/assetlinks.json',
  'GET /app-icon.png',
  'GET /after-hours',
  'GET /after-hours/board',
  'GET /alerts',
  'GET /earnings-events',
  'GET /stocks/search',
  'GET /stocks/:ticker/venues',
  'GET /stocks/:ticker/versions',
  'GET /stocks/:ticker/comparison',
  'GET /stocks/:ticker/next-open',
  'GET /news',
  'GET /news/first-publication',
  'GET /tokens/:mint/news',
  'GET /tokens/:mint/ohlcv',
  'GET /portfolio/:wallet',
  'GET /smart-wallets',
  'GET /smart-wallets/activity',
  'POST /rpc',
  'POST /swap',
])

describe('the API in demo mode, with no keys', () => {
  it('every route has a probe', () => {
    const routes = createApp(testConfig)
      .routes.filter((route) => route.method !== 'ALL')
      .map((route) => `${route.method} ${route.path}`)
    expect(new Set(routes)).toEqual(PROBED_ROUTES)
  })

  it('serves the identity of the app that a wallet verifies: the asset links as JSON and the icon as a PNG', async () => {
    const links = await fetch(`${API_URL}${ASSET_LINKS_PATH}`, { redirect: 'error' })
    expect(links.status).toBe(200)
    expect(links.headers.get('content-type')).toContain('application/json')
    expect(JSON.stringify(await links.json())).toContain('android_app')

    const icon = await fetch(`${API_URL}${APP_ICON_PATH}`, { redirect: 'error' })
    expect(icon.status).toBe(200)
    expect(icon.headers.get('content-type')).toBe('image/png')
  })

  it('says that it is the demo', async () => {
    expect(healthSchema.parse(await get('/health'))).toMatchObject({ status: 'ok', demo: true })
  })

  it('serves a portfolio, the chart of a holding, news and alerts, each as the app reads them', async () => {
    const portfolio = portfolioSchema.parse(await get(`/portfolio/${WALLET}`))
    expect(portfolio.totalValueUsd).toBeGreaterThan(0)
    const held = portfolio.holdings.find((holding) => holding.priceUsd !== null)
    expect(held, 'a priced holding').toBeDefined()

    const candles = ohlcvCandleSchema.array().parse(await get(`/tokens/${held?.mint}/ohlcv?timeframe=24h`))
    expect(candles.length).toBeGreaterThan(1)
    expect(newsFeedSchema.parse(await get(`/news?mints=${WSOL_MINT}&limit=5`)).items.length).toBeGreaterThan(0)
    expect(newsFeedSchema.parse(await get(`/tokens/${WSOL_MINT}/news?limit=5`)).items.length).toBeGreaterThan(0)
    expect(alertsSchema.parse(await get(`/alerts?wallet=${WALLET}&since=${LONG_AGO}`)).items.length).toBeGreaterThan(0)
  })

  it('leaves the answer about a shared link to the live mode: the demo has no news archive to search', async () => {
    const link = encodeURIComponent(
      'https://www.cnbc.com/2026/12/14/india-indigo-flights-cancelled-microsoft-outage.html',
    )
    expect(firstPublicationSchema.parse(await get(`/news/first-publication?url=${link}`))).toEqual({
      status: 'unavailable',
    })
    expect((await fetch(`${API_URL}/news/first-publication?url=nothing`)).status).toBe(400)
  })

  it('serves the earnings events under way at the recording, each ending after it', async () => {
    const result = earningsEventsSchema.parse(await get(`/earnings-events?tickers=${EARNINGS_TICKERS.join(',')}`))
    expect(result.events.length).toBeGreaterThan(0)
    for (const event of result.events) {
      expect(Date.parse(event.endsAt)).toBeGreaterThan(Date.parse(result.asOf))
    }
  })

  it('serves the track records of smart wallets and an activity feed with no chain read', async () => {
    smartWalletsSchema.parse(await get('/smart-wallets'))
    const since = new Date(Date.now() - 3_600_000).toISOString()
    const activity = walletActivitySchema.parse(await get(`/smart-wallets/activity?wallets=${WALLET}&since=${since}`))
    expect(activity).toMatchObject({ buys: [], unavailable: [] })
    expect((await fetch(`${API_URL}/smart-wallets/activity?wallets=nope&since=${since}`)).status).toBe(400)
  })

  it('serves the After Hours feed with news from closed hours and a move on Solana', async () => {
    const feed = afterHoursFeedSchema.parse(await get('/after-hours'))
    expect(feed.items.some((item) => item.closedAtPublish)).toBe(true)
    // The headline move of the card is the one since the last close.
    expect(feed.items.some((item) => item.moveSinceLastClosePct !== null && item.token.liquidityUsd !== null)).toBe(
      true,
    )
  })

  it('serves the board of the recorded stocks and finds one of them by its company name', async () => {
    const board = boardSchema.parse(await get('/after-hours/board'))
    expect(board.items.length).toBeGreaterThan(0)
    const [first] = board.items
    expect(first?.series.length).toBeGreaterThan(1)
    const found = stockSearchSchema.parse(await get(`/stocks/search?q=${encodeURIComponent(first?.company ?? '')}`))
    expect(found.results.find((hit) => hit.ticker === first?.ticker)).toMatchObject({ onBoard: true })
  })

  it('describes itself to a program: a JSON index, an OpenAPI document, a guide, and JSON for an unknown route', async () => {
    const index = (await get('/')) as { routes: { path: string }[] }
    expect(index.routes.map((route) => route.path)).toContain('/after-hours/board')
    const openapi = (await get('/openapi.json')) as { openapi: string; paths: Record<string, unknown> }
    expect(openapi.openapi).toMatch(/^3\./)
    expect(Object.keys(openapi.paths)).toContain('/stocks/{ticker}')
    const guide = await fetch(`${API_URL}/llms.txt`)
    expect(guide.status).toBe(200)
    expect(await guide.text()).toContain('/after-hours/board')
    const missing = await fetch(`${API_URL}/no-such-route`)
    expect(missing.status).toBe(404)
    expect(await missing.json()).toMatchObject({ error: 'not_found' })
  })

  it('serves one stock of the board by its ticker, in any case', async () => {
    const board = boardSchema.parse(await get('/after-hours/board'))
    const ticker = board.items[0]?.ticker ?? ''
    expect(stockSchema.parse(await get(`/stocks/${ticker.toLowerCase()}`)).stock.ticker).toBe(ticker)
  })

  it('lists the tokenized versions of a recorded stock, each with its pool price and liquidity', async () => {
    const [first] = boardSchema.parse(await get('/after-hours/board')).items
    const answer = stockVersionsSchema.parse(await get(`/stocks/${first?.ticker}/versions`))
    expect(answer.versions.length).toBeGreaterThan(0)
    expect(answer.versions.some((version) => version.token.priceUsd !== null)).toBe(true)
    expect((await fetch(`${API_URL}/stocks/ZZZZ/versions`)).status).toBe(404)
  })

  it('answers the comparison of a recorded stock with a closed or an open window, and refuses a bad time', async () => {
    const [first] = boardSchema.parse(await get('/after-hours/board')).items
    const since = encodeURIComponent('2026-12-12T12:00:00.000Z')
    expect(versionComparisonSchema.parse(await get(`/stocks/${first?.ticker}/comparison?since=${since}`)).ticker).toBe(
      first?.ticker,
    )
    expect((await fetch(`${API_URL}/stocks/${first?.ticker}/comparison?since=yesterday`)).status).toBe(400)
  })

  it('estimates the next open of a recorded stock as of the recording, with no track record yet', async () => {
    const board = boardSchema.parse(await get('/after-hours/board'))
    const [first] = board.items
    const answer = nextOpenSchema.parse(await get(`/stocks/${first?.ticker}/next-open`))
    expect(answer).toMatchObject({ ticker: first?.ticker, asOf: board.asOf })
    expect(answer.trackRecord.all.n).toBe(0)
    if (answer.status === 'estimate') expect(answer.estimate?.lowPct).toBeLessThan(answer.estimate?.highPct ?? 0)
  })

  it('has no venues in demo mode: the recording has none, and the answer says so', async () => {
    expect(stockVenuesResponseSchema.parse(await get('/stocks/NVDA/venues'))).toEqual({ ticker: 'NVDA', venues: null })
  })

  it('refuses an RPC method outside the allowlist, without calling a Solana node', async () => {
    const response = await post('/rpc', { jsonrpc: '2.0', id: 1, method: 'sendTransaction', params: ['tx'] })
    expect(response.status).toBe(400)
    expect(await response.json()).toMatchObject({ error: { message: 'method not allowed' } })
  })

  it('has the swap route mounted: a request with no valid body is refused before any network call', async () => {
    const response = await post('/swap', {})
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'invalid_swap' })
  })

  // Last: it uses up the allowance of this client.
  it('answers 429 with Retry-After when a client asks too often', async () => {
    const answers = await Promise.all(
      Array.from({ length: 200 }, () => fetch(`${API_URL}/news?mints=${WSOL_MINT}&limit=1`)),
    )
    const refused = answers.find((answer) => answer.status === 429)
    expect(refused, 'a 429 within 200 requests').toBeDefined()
    expect(Number(refused?.headers.get('retry-after'))).toBeGreaterThan(0)
  })
})

describe('the image started in live mode without a key', () => {
  it('stops at once and names the field, not a value', () => {
    // The keys are unset by name, so the result does not depend on what the example file holds.
    const result = spawnSync(
      'docker',
      [
        ...['run', '--rm', '--env-file', ENV_EXAMPLE],
        ...['-e', 'DEMO_MODE=false', '-e', 'ANGLER_API_KEY=', '-e', 'COINGECKO_API_KEY='],
        API_IMAGE,
      ],
      { encoding: 'utf8', timeout: 60_000 },
    )
    expect(result.status).toBe(1)
    expect(result.stderr.split('\n')).toContain('Error: invalid environment: DEMO_MODE, COINGECKO_API_KEY')
  })
})
