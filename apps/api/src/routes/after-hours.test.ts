import { afterHoursFeedSchema } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { createApp } from '../app'
import { testConfig } from '../testing'

const app = createApp(testConfig)

describe('GET /after-hours in demo mode', () => {
  it('serves the recorded feed, as of the recording, in the shape of the shared contract', async () => {
    const response = await app.request('/after-hours')
    expect(response.status).toBe(200)
    const feed = afterHoursFeedSchema.parse(await response.json())
    expect(feed.items.length).toBeGreaterThan(0)
    expect(feed.asOf).toMatch(/^2026-12-/)
  })

  it('has news from closed and from open hours, with a move on Solana for some of it', async () => {
    const feed = afterHoursFeedSchema.parse(await (await app.request('/after-hours')).json())
    expect(feed.items.some((item) => item.closedAtPublish)).toBe(true)
    expect(feed.items.some((item) => !item.closedAtPublish)).toBe(true)
    expect(feed.items.some((item) => item.moveSinceClosePct !== null && item.moveSincePublishPct !== null)).toBe(true)
  })

  it('has each news item once, newest first', async () => {
    const feed = afterHoursFeedSchema.parse(await (await app.request('/after-hours')).json())
    const ids = feed.items.map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    const times = feed.items.map((item) => Date.parse(item.publishedAt))
    expect(times).toEqual([...times].sort((a, b) => b - a))
  })
})
