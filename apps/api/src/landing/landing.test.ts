import { describe, expect, it, vi } from 'vitest'

import { createApp } from '../app'
import { testConfig } from '../testing'
import { releaseLine, renderPage } from './page'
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
