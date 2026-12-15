import { readFileSync, readdirSync } from 'node:fs'

import { afterHoursFeedSchema, alertsSchema, newsFeedSchema } from '@angler-pocket/shared'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { createApp } from '../../app'
import { fixturesDir } from '../../demo/schema'
import { WSOL_MINT } from '../../solana/constants'
import { address, testConfig } from '../../../test-support/helpers'

type Recorded = { id: number; published_at: string }

function recordedTimes(): Map<string, string> {
  const items = readdirSync(`${fixturesDir}angler`).flatMap(
    (name) => (JSON.parse(readFileSync(`${fixturesDir}angler/${name}`, 'utf8')) as { items: Recorded[] }).items,
  )
  const stocks = (JSON.parse(readFileSync(`${fixturesDir}after-hours.json`, 'utf8')) as { news: Recorded[] }).news
  return new Map([...items, ...stocks].map((item) => [String(item.id), item.published_at]))
}

const recorded = recordedTimes()
const app = createApp(testConfig)
const LONG_AGO = '2020-01-01T00:00:00.000Z'

async function json(path: string): Promise<unknown> {
  return (await app.request(path)).json()
}

const routes: [string, () => Promise<{ id: string; publishedAt: string }[]>][] = [
  ['/after-hours', async () => afterHoursFeedSchema.parse(await json('/after-hours')).items],
  [
    '/tokens/:mint/news of a stock',
    async () => {
      const feed = afterHoursFeedSchema.parse(await json('/after-hours'))
      return newsFeedSchema.parse(await json(`/tokens/${feed.items[0]?.token.mint}/news`)).items
    },
  ],
  ['/news', async () => newsFeedSchema.parse(await json(`/news?mints=${WSOL_MINT}`)).items],
  ['/alerts', async () => alertsSchema.parse(await json(`/alerts?wallet=${address(1)}&since=${LONG_AGO}`)).items],
]

describe('the publication time of a recorded article in demo mode', () => {
  afterEach(() => vi.useRealTimers())

  // One article has one time on every route, the time it was recorded at, whatever the clock says.
  it.each(routes)('on %s is the recorded time, whenever it is asked', async (_route, read) => {
    for (const now of ['2026-12-09T04:00:00Z', '2026-12-09T04:05:00Z']) {
      vi.useFakeTimers({ now: new Date(now), toFake: ['Date'] })
      const items = await read()
      expect(items.length).toBeGreaterThan(0)
      for (const { id, publishedAt } of items) {
        expect(Date.parse(publishedAt), id).toBe(Date.parse(recorded.get(id) ?? ''))
      }
    }
  })
})
