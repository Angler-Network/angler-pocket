import { describe, expect, it, vi } from 'vitest'

import type { StoryItem } from './angler-feed'
import { storyItem } from '../../test-support/story-item'
import { createUrlIndex } from './url-index'

const HOUR = 3_600_000
const START = Date.parse('2026-12-14T04:00:00Z')

function setup(pages: (from: Date) => StoryItem[]) {
  let time = START
  const since = vi.fn((from: Date) => Promise.resolve(pages(from)))
  const index = createUrlIndex({
    feed: { since },
    windowMs: 48 * HOUR,
    overlapMinutes: 30,
    refreshMs: 60_000,
    now: () => time,
  })
  return {
    index,
    since,
    advance: (ms: number) => {
      time += ms
    },
  }
}

const cnbc = storyItem({
  id: 2,
  url: 'https://www.cnbc.com/2026/12/14/a.html?utm_source=rss',
  published_at: '2026-12-14T03:17:35Z',
  canonical_id: 1,
})

describe('url index', () => {
  it('says warming until the first read is done, then finds an item by its normalized link', async () => {
    const { index, since } = setup(() => [cnbc])
    expect(await index.find('cnbc.com/2026/12/14/a.html')).toEqual({ status: 'warming' })
    await vi.waitFor(async () => {
      expect(await index.find('cnbc.com/2026/12/14/a.html')).toEqual({ status: 'ready', item: cnbc })
    })
    expect(since.mock.calls[0]?.[0]).toEqual(new Date(START - 48 * HOUR))
  })

  it('has no item for a link that no item has', async () => {
    const { index } = setup(() => [cnbc])
    await index.find('x')
    await vi.waitFor(async () => {
      expect(await index.find('example.com/other')).toEqual({ status: 'ready', item: null })
    })
  })

  it('reads again after the refresh time, from before the end of the last read, and drops what left the window', async () => {
    const old = storyItem({ id: 9, url: 'https://old.example.com/a', published_at: '2026-12-12T03:00:00Z' })
    const fresh = storyItem({ id: 10, url: 'https://new.example.com/a', published_at: '2026-12-14T04:30:00Z' })
    let call = 0
    const { index, since, advance } = setup(() => (call++ === 0 ? [old, cnbc] : [fresh]))
    await index.find('x')
    await vi.waitFor(async () => {
      expect((await index.find('old.example.com/a')).status).toBe('ready')
    })
    advance(2 * HOUR)
    expect(await index.find('new.example.com/a')).toEqual({ status: 'ready', item: fresh })
    expect(since.mock.calls[1]?.[0]).toEqual(new Date(START - 30 * 60_000))
    expect(await index.find('old.example.com/a')).toEqual({ status: 'ready', item: null })
    expect(await index.find('cnbc.com/2026/12/14/a.html')).toMatchObject({ status: 'ready', item: { id: 2 } })
  })

  it('keeps the last good index when a later read fails', async () => {
    let fail = false
    const { index, advance } = setup(() => {
      if (fail) throw new Error('angler is down')
      return [cnbc]
    })
    await index.find('x')
    await vi.waitFor(async () => {
      expect((await index.find('x')).status).toBe('ready')
    })
    fail = true
    advance(HOUR)
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(await index.find('cnbc.com/2026/12/14/a.html')).toMatchObject({ status: 'ready', item: { id: 2 } })
  })

  it('keeps the first item of a link that two items share', async () => {
    const twin = storyItem({ id: 3, url: 'https://cnbc.com/2026/12/14/a.html', published_at: '2026-12-14T03:17:45Z' })
    const { index } = setup(() => [cnbc, twin])
    await index.find('x')
    await vi.waitFor(async () => {
      expect(await index.find('cnbc.com/2026/12/14/a.html')).toMatchObject({ status: 'ready', item: { id: 2 } })
    })
  })
})
