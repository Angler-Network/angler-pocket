import type { AfterHoursFeed } from '@angler-pocket/shared'
import { beforeAll, describe, expect, it } from 'vitest'

import { createApp } from '../app'
import { loadConfig } from '../core/config'
import { testConfig } from '../../test-support/helpers'
import { pickStories } from './alert-pick'

// The rules as the API runs them with no LANDING_ALERT_* set: the defaults of the config.
const rules = loadConfig({
  PORT: '8787',
  COINGECKO_BASE_URL: 'https://api.coingecko.example/api/v3',
  COINGECKO_PLAN: 'demo',
  ANGLER_BASE_URL: 'https://angler.example',
  SOLANA_RPC_URL: 'https://rpc.example',
  RPC_TIMEOUT_MS: '10000',
  CACHE_TTL_SECONDS: '60',
}).landing
let feed: AfterHoursFeed

// The feed of the recording: real headlines and real moves, as the page reads them in demo mode.
beforeAll(async () => {
  feed = (await (await createApp(testConfig).request('/after-hours')).json()) as AfterHoursFeed
})

const titleOf = (start: string) => {
  const item = feed.items.find((story) => story.title.startsWith(start))
  if (item === undefined) throw new Error(`the recording has no story "${start}"`)
  return item
}

describe('the stories of the alert cards', () => {
  it('skips forecasts and stories whose token barely moved', () => {
    const forecast = titleOf('Latest forecasts: Nvidia stock can jump 84%')
    const quiet = titleOf('Hackers Begin Probing Microsoft')
    const headlines = pickStories(feed.items, rules).map((story) => story.item.title)
    expect(headlines).not.toContain(forecast.title)
    expect(headlines).not.toContain(quiet.title)
    expect(headlines.length).toBeGreaterThan(0)
  })

  it('keeps only real moves, since the close first, and one story per ticker', () => {
    const picked = pickStories(feed.items, rules)
    for (const story of picked) {
      expect(Math.abs(story.movePct)).toBeGreaterThanOrEqual(rules.alertMinMovePct)
      const expected = story.since === 'close' ? story.item.moveSinceLastClosePct : story.item.moveSincePublishPct
      expect(story.movePct).toBe(expected)
    }
    const tickers = picked.map((story) => story.item.ticker)
    expect(new Set(tickers).size).toBe(tickers.length)
  })

  it('puts the story Angler rates most important first, then the largest move', () => {
    const small = titleOf('House NDAA to block')
    const large = titleOf('Microsoft calls for AI limits')
    expect(pickStories([small, large], rules).map((story) => story.item.title)).toEqual([large.title, small.title])
    const rated = [
      { ...small, importance: 80 },
      { ...large, importance: 40 },
    ]
    expect(pickStories(rated, rules).map((story) => story.item.title)).toEqual([small.title, large.title])
  })

  it('skips every pattern of the default list', () => {
    const base = titleOf('House NDAA to block')
    const skipped = [
      'Nvidia stock could double',
      'Tesla price prediction for 2027',
      'Top 5 AI stocks to buy',
      'Analysts see 40% upside by 2028 for Apple',
    ]
    expect(
      pickStories(
        skipped.map((title) => ({ ...base, title })),
        rules,
      ),
    ).toEqual([])
  })
})
