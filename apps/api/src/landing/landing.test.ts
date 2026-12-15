import { describe, expect, it, vi } from 'vitest'

import { createApp } from '../app'
import { testConfig } from '../../test-support/helpers'
import { toLandingMarket } from './landing-market'
import { releaseLine, renderPage } from './page'
import { formatMove, marqueeHtml } from './sections'

const COINGECKO = 'https://www.coingecko.com/en/api'
import type { LatestApk } from './release'

const apk: LatestApk = {
  version: 'v0.2.2',
  sizeBytes: 63_106_750,
  url: 'https://github.example.test/pocket/releases/download/v0.2.2/angler-pocket-v0.2.2-arm64-v8a.apk',
  releaseUrl: 'https://github.example.test/pocket/releases/tag/v0.2.2',
  publishedAt: '2026-12-13T08:30:00Z',
}

describe('the landing page', () => {
  it('names the version, the size and the day of the latest APK', () => {
    expect(releaseLine(apk)).toBe('v0.2.2 · 60 MB · Android, arm64 · 13 Dec 2026')
    expect(releaseLine(null)).toBe('The latest release on GitHub · Android, arm64')
  })

  it('links the demo in the footer and shows its section only when a page of the video is set', () => {
    const template = '{{demo}}{{demoSection}}'
    expect(renderPage(template, testConfig.landing, apk)).toBe('')
    const page = renderPage(template, { ...testConfig.landing, demoVideoUrl: 'https://video.example.test/watch' }, apk)
    expect(page).toContain('<a href="https://video.example.test/watch">Watch the demo</a>')
    expect(page).toContain('id="demo"')
  })

  it('serves a part of a video file when the player asks for a range', async () => {
    const app = createApp(testConfig)
    const headers = { host: testConfig.landing.host, range: 'bytes=0-9' }
    const part = await app.request('/assets/demo-loop.mp4', { headers })
    expect(part.status).toBe(206)
    expect(part.headers.get('content-type')).toBe('video/mp4')
    expect((await part.arrayBuffer()).byteLength).toBe(10)
  })

  it('is served only for the landing host, and the API still answers there', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')))
    const app = createApp(testConfig)
    const onLanding = await app.request('/', { headers: { host: testConfig.landing.host } })
    expect(onLanding.headers.get('content-type')).toContain('text/html')
    const html = await onLanding.text()
    expect(html).toContain('Download APK')
    // Every asset URL carries the hash of its file, so a deploy is never hidden behind a cached old script.
    expect(html).toMatch(/src="\/assets\/site\.js\?v=[0-9a-f]{12}"/)
    expect(html).not.toMatch(/\/assets\/[\w.-]+"/)
    expect((await app.request('/')).headers.get('content-type')).toContain('application/json')
    const health = await app.request('/health', { headers: { host: testConfig.landing.host } })
    expect(health.status).toBe(200)
    // GitHub cannot be read: the button falls back to the releases page.
    const download = await app.request('/download', { headers: { host: testConfig.landing.host } })
    expect(download.headers.get('location')).toBe(`${testConfig.landing.repoUrl}/releases/latest`)
    // A link checker asks with HEAD: the same answer, without a body.
    const head = await app.request('/download', { method: 'HEAD', headers: { host: testConfig.landing.host } })
    expect(head.status).toBe(302)
    expect(head.headers.get('location')).toBe(`${testConfig.landing.repoUrl}/releases/latest`)
    const headPage = await app.request('/', { method: 'HEAD', headers: { host: testConfig.landing.host } })
    expect(headPage.headers.get('content-type')).toContain('text/html')
    vi.unstubAllGlobals()
  })
})

describe('the legal pages of the landing', () => {
  it.each([
    ['/privacy', 'Privacy policy'],
    ['/terms', 'Terms of service'],
  ])('serves %s on the landing host as a public page', async (path, title) => {
    const app = createApp(testConfig)
    const response = await app.request(path, { headers: { host: testConfig.landing.host } })
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/html')
    const html = await response.text()
    expect(html).toContain(`<h1>${title}</h1>`)
    expect(html).toMatch(/\/assets\/mark\.svg\?v=[0-9a-f]{12}/)
    // Not on the API host: there it is a route that does not exist.
    expect((await app.request(path)).status).toBe(404)
  })
})

describe('the market on the landing page', () => {
  it('writes a move with a true minus, and a move that rounds to zero with no sign', () => {
    expect(formatMove(1.204)).toBe('+1.20%')
    expect(formatMove(-0.4)).toBe('\u22120.40%')
    expect(formatMove(-0.001)).toBe('0.00%')
  })

  // The board is data from upstream: a name or a logo must never become markup in the page.
  it('escapes what the board says and keeps only an https logo', () => {
    const html = marqueeHtml(
      [
        { ticker: 'NVDA', company: '<script>x</script>', logoUrl: 'javascript:alert(1)', movePct: 1 },
        { ticker: 'AAPL', company: 'Apple', logoUrl: 'https://img.example.test/a.png', movePct: -2 },
      ],
      COINGECKO,
    )
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('javascript:')
    expect(html).toContain('src="https://img.example.test/a.png"')
    // The attribution sits next to the data it labels, as a link.
    expect(html).toContain(`<a class="attrib" href="${COINGECKO}">Data by CoinGecko</a>`)
  })

  it('has no coverage section when the board could not be read', () => {
    expect(marqueeHtml([], COINGECKO)).toBe('')
  })

  it('takes the first stocks of the board, and the picked stories as cards with the move they were picked by', () => {
    const entry = {
      ticker: 'NVDA',
      company: 'NVIDIA',
      logoUrl: null,
      token: { logoUrl: null, symbol: 'nvdax', priceUsd: 128 },
      moveSinceLastClosePct: 0.5,
      series: [],
      allVenues: null,
    }
    const item = (
      ticker: string,
      title: string,
      moveSinceLastClosePct: number | null,
      moveSincePublishPct: number | null = null,
    ) => ({
      ticker,
      title,
      source: 'Wire',
      publishedAt: '2026-12-12T09:00:00Z',
      moveSinceLastClosePct,
      moveSincePublishPct,
    })
    const market = toLandingMarket(
      { items: [entry, { ...entry, ticker: 'AAPL' }] } as unknown as Parameters<typeof toLandingMarket>[0],
      {
        items: [
          item('AAPL', 'since the close', 1.5),
          item('TSLA', 'no move', null),
          item('NVDA', 'since the news', 0.2, -3),
        ],
      } as unknown as Parameters<typeof toLandingMarket>[1],
      { marqueeStocks: 1, alertCards: 2, plateRows: 1, quoteTicker: 'NVDA', alertMinMovePct: 1, alertSkipPatterns: [] },
    )
    expect(market.stocks.map((stock) => stock.ticker)).toEqual(['NVDA'])
    expect(market.alerts.map((alert) => [alert.headline, alert.since])).toEqual([
      ['since the news', 'news'],
      ['since the close', 'close'],
    ])
    expect(market.plates.alert?.headline).toBe('since the news')
  })
})
