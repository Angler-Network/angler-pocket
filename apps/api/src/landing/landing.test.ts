import { describe, expect, it, vi } from 'vitest'

import { createApp } from '../app'
import { testConfig } from '../testing'
import { toLandingMarket } from './market'
import { releaseLine, renderPage } from './page'
import { formatMove, marqueeHtml } from './sections'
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

  it('shows the video block only when a video URL is set, and escapes what it puts in', () => {
    const template = '<p>{{release}}</p>{{video}}'
    expect(renderPage(template, testConfig.landing, apk)).not.toContain('<iframe')
    const page = renderPage(
      template,
      { ...testConfig.landing, videoUrl: 'https://video.example.test/embed/1?a=1&b=2' },
      apk,
    )
    expect(page).toContain('<iframe src="https://video.example.test/embed/1?a=1&#38;b=2"')
  })

  it('links the demo in the footer only when a page of the video is set', () => {
    const template = '{{demo}}'
    expect(renderPage(template, testConfig.landing, apk)).toBe('')
    const page = renderPage(template, { ...testConfig.landing, demoVideoUrl: 'https://video.example.test/watch' }, apk)
    expect(page).toBe('<a href="https://video.example.test/watch">Watch the demo</a>')
  })

  it('is served only for the landing host, and the API still answers there', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')))
    const app = createApp(testConfig)
    const onLanding = await app.request('/', { headers: { host: testConfig.landing.host } })
    expect(onLanding.headers.get('content-type')).toContain('text/html')
    expect(await onLanding.text()).toContain('Download APK')
    expect((await app.request('/')).headers.get('content-type')).toContain('application/json')
    const health = await app.request('/health', { headers: { host: testConfig.landing.host } })
    expect(health.status).toBe(200)
    // GitHub cannot be read: the button falls back to the releases page.
    const download = await app.request('/download', { headers: { host: testConfig.landing.host } })
    expect(download.headers.get('location')).toBe(`${testConfig.landing.repoUrl}/releases/latest`)
    vi.unstubAllGlobals()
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
    const html = marqueeHtml([
      { ticker: 'NVDA', company: '<script>x</script>', logoUrl: 'javascript:alert(1)', movePct: 1 },
      { ticker: 'AAPL', company: 'Apple', logoUrl: 'https://img.example.test/a.png', movePct: -2 },
    ])
    expect(html).not.toContain('<script>')
    expect(html).not.toContain('javascript:')
    expect(html).toContain('src="https://img.example.test/a.png"')
  })

  it('has no coverage section when the board could not be read', () => {
    expect(marqueeHtml([])).toBe('')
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
