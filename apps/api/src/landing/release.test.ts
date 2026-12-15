import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { testConfig } from '../../test-support/helpers'
import { createLatestApk } from './release'
import { MS_PER_SECOND } from '../core/time'

function release(tag: string) {
  return {
    tag_name: tag,
    html_url: `https://github.example.test/pocket/releases/tag/${tag}`,
    published_at: '2026-12-13T21:00:00Z',
    assets: [
      {
        name: `angler-pocket-${tag}-arm64-v8a.apk`,
        size: 63_000_000,
        browser_download_url: `https://github.example.test/pocket/releases/download/${tag}/angler-pocket-${tag}-arm64-v8a.apk`,
      },
    ],
  }
}

describe('the latest APK of the landing', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  // The download link is a promise to give the newest build: a release made after the last lookup must be there on the
  // first request after the lookup expires, not on the one after it.
  it('serves a new release to the first download after the lookup expired', async () => {
    let tag = 'v0.2.4'
    const fetchImpl = vi.fn(() => Promise.resolve(Response.json(release(tag))))
    const latest = createLatestApk(testConfig, fetchImpl)

    expect((await latest({ fresh: true }))?.version).toBe('v0.2.4')
    tag = 'v0.2.5'
    expect((await latest({ fresh: true }))?.version).toBe('v0.2.4')

    vi.advanceTimersByTime((testConfig.landing.releaseTtlSeconds + 1) * MS_PER_SECOND)
    expect((await latest({ fresh: true }))?.version).toBe('v0.2.5')
  })

  it('keeps the last release when GitHub cannot be read', async () => {
    let up = true
    const fetchImpl = vi.fn(() =>
      up ? Promise.resolve(Response.json(release('v0.2.4'))) : Promise.reject(new Error('down')),
    )
    const latest = createLatestApk(testConfig, fetchImpl)
    expect((await latest({ fresh: true }))?.version).toBe('v0.2.4')
    up = false
    vi.advanceTimersByTime((testConfig.landing.releaseTtlSeconds + 1) * MS_PER_SECOND)
    expect((await latest({ fresh: true }))?.version).toBe('v0.2.4')
  })
})
