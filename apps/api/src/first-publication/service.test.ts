import type { Board, BoardEntry, OhlcvCandle } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { boardExample } from '../discovery/examples'
import { address } from '../../test-support/helpers'
import type { StoryItem } from './angler-feed'
import { createFirstPublication, type FirstPublicationDeps } from './service'
import { storyItem } from '../../test-support/story-item'

const MSFT_MINT = address(7)
const [base] = boardExample.items
if (base === undefined) throw new Error('the board example has no stock')
const msft: BoardEntry = {
  ...base,
  ticker: 'MSFT',
  company: 'Microsoft',
  token: { ...base.token, mint: MSFT_MINT },
}
const board: Board = { ...boardExample, items: [msft] }

const equity = (ticker: string, confidence = 0.99) => ({
  type: 'equity' as const,
  name: ticker,
  canonical_id: ticker,
  confidence,
})

// The story of 14 December 2026: the Bloomberg item is the first row; the others repeat it and carry no tags.
const bloomberg = storyItem({
  id: 1356565,
  source_id: 8324,
  url: 'https://www.bloomberg.com/news/articles/2026-12-14/india-s-indigo-cancels-flights-amid-microsoft-services-outage',
  title: 'India’s IndiGo Cancels Flights Amid Microsoft Services Outage',
  published_at: '2026-12-14T00:44:27Z',
  entities: [equity('MSFT', 0.9959)],
})
const hindustanTimes = storyItem({
  id: 1357206,
  source_id: 8294,
  url: 'https://www.hindustantimes.com/india-news/indigo-cancels-flights-revises-schedule-101797210271051.html',
  published_at: '2026-12-14T01:29:05Z',
  canonical_id: 1356565,
})
const cnbc = storyItem({
  id: 1358281,
  source_id: 8332,
  url: 'https://www.cnbc.com/2026/12/14/india-indigo-flights-cancelled-microsoft-outage.html',
  published_at: '2026-12-14T03:17:35Z',
  canonical_id: 1356565,
})
// The related list of any row leaves that row out.
const relatedOf = (id: number) => [bloomberg, hindustanTimes, cnbc].filter((row) => row.id !== id)

const candle = (time: string, close: number): OhlcvCandle => ({
  time: Date.parse(time) / 1000,
  open: close,
  high: close,
  low: close,
  close,
  volume: 1,
})
const closes = { before: candle('2026-12-14T00:43:00Z', 446.0212), latest: candle('2026-12-14T04:31:00Z', 442.8447) }

function setup(
  options: { item?: StoryItem | null; status?: 'warming' | 'ready'; deps?: Partial<FirstPublicationDeps> } = {},
) {
  const related = vi.fn((id: number) => Promise.resolve<StoryItem[]>(relatedOf(id)))
  const closesOf = vi.fn(() => Promise.resolve<typeof closes | null>(closes))
  const answer = createFirstPublication({
    index: {
      find: () =>
        Promise.resolve(
          options.status === 'warming' ? { status: 'warming' } : { status: 'ready', item: options.item ?? null },
        ),
    },
    feed: { related },
    board: () => Promise.resolve(board),
    closes: closesOf,
    limits: { minEntityConfidence: 0.95, maxEquityTags: 3 },
    scope: { hours: 48, language: 'en' },
    now: () => new Date('2026-12-14T05:00:00Z'),
    ...options.deps,
  })
  return { answer, related, closesOf }
}

describe('first publication of a shared link', () => {
  it('finds the Bloomberg item as the oldest publication of the story that the CNBC link is in', async () => {
    const { answer, related, closesOf } = setup({ item: cnbc })
    const found = await answer('cnbc.com/2026/12/14/india-indigo-flights-cancelled-microsoft-outage.html')
    expect(found.status).toBe('matched')
    if (found.status !== 'matched') return
    expect(related).toHaveBeenCalledWith(1358281)
    expect(found.ticker).toBe('MSFT')
    expect(found.company).toBe('Microsoft')
    expect(found.shared).toMatchObject({ id: '1358281', source: 'cnbc.com', sourceId: 8332, canonicalId: '1356565' })
    expect(found.earliest).toMatchObject({
      id: '1356565',
      source: 'bloomberg.com',
      sourceId: 8324,
      canonicalId: null,
      publishedAt: '2026-12-14T00:44:27.000Z',
    })
    expect(found.publications.map((publication) => publication.id)).toEqual(['1356565', '1357206', '1358281'])
    expect(closesOf).toHaveBeenCalledWith(MSFT_MINT, new Date('2026-12-14T00:44:27Z'))
    expect(found.move?.changePct).toBeCloseTo(-0.7122, 3)
    expect(found.move).toMatchObject({ priceAtFirstUsd: 446.0212, priceNowUsd: 442.8447, mint: MSFT_MINT })
    expect(found.source).toContain('CoinGecko')
  })

  it('adds the shared item itself, which the related list leaves out, and sorts by the time of publication', async () => {
    const { answer } = setup({
      item: hindustanTimes,
      deps: { feed: { related: () => Promise.resolve([cnbc, bloomberg]) } },
    })
    const found = await answer('x')
    expect(found.status === 'matched' && found.publications.map((publication) => publication.id)).toEqual([
      '1356565',
      '1357206',
      '1358281',
    ])
  })

  it('leaves out a row older than the scan or later than the clock, which cannot lead the story', async () => {
    const old = storyItem({ id: 1300000, url: 'https://old.example.com/a', published_at: '2026-10-01T08:00:00Z' })
    const ahead = storyItem({ id: 1399999, url: 'https://ahead.example.com/a', published_at: '2026-12-15T08:00:00Z' })
    const { answer } = setup({
      item: cnbc,
      deps: { feed: { related: () => Promise.resolve([old, ahead, bloomberg]) } },
    })
    const found = await answer('x')
    expect(found.status === 'matched' && found.publications.map((publication) => publication.id)).toEqual([
      '1356565',
      '1358281',
    ])
  })

  it('is its own earliest when the shared link is the first publication', async () => {
    const { answer } = setup({ item: bloomberg })
    const found = await answer('x')
    expect(found.status === 'matched' && found.earliest.id === found.shared.id).toBe(true)
  })

  it('has no match for a link that is in no item', async () => {
    expect(await setup({ item: null }).answer('example.com/unknown')).toEqual({
      status: 'none',
      scope: { hours: 48, language: 'en' },
    })
  })

  it('has no match for a story of no stock on the board, a roundup, or an equity that Angler is not sure of', async () => {
    const other = storyItem({ ...bloomberg, entities: [equity('AAPL')] })
    expect(
      (await setup({ item: other, deps: { feed: { related: () => Promise.resolve([]) } } }).answer('x')).status,
    ).toBe('none')
    const roundup = storyItem({
      ...bloomberg,
      entities: [equity('MSFT'), equity('AAPL'), equity('NVDA'), equity('AMD')],
    })
    expect(
      (await setup({ item: roundup, deps: { feed: { related: () => Promise.resolve([]) } } }).answer('x')).status,
    ).toBe('none')
    const unsure = storyItem({ ...bloomberg, entities: [equity('MSFT', 0.5)] })
    expect(
      (await setup({ item: unsure, deps: { feed: { related: () => Promise.resolve([]) } } }).answer('x')).status,
    ).toBe('none')
  })

  it('does not let a time of midnight, which is a date without a time, make a publication the earliest', async () => {
    const dateOnly = storyItem({ ...hindustanTimes, published_at: '2026-12-14T00:00:00Z' })
    const { answer } = setup({ item: cnbc, deps: { feed: { related: () => Promise.resolve([bloomberg, dateOnly]) } } })
    const found = await answer('x')
    if (found.status !== 'matched') throw new Error('expected a match')
    expect(found.earliest.id).toBe('1356565')
    expect(found.publications.map((publication) => publication.id)).toEqual(['1356565', '1358281'])
  })

  it('says unavailable while the news is still being read', async () => {
    expect(await setup({ status: 'warming' }).answer('x')).toEqual({ status: 'unavailable' })
  })

  it('keeps the story without a move when the price cannot be compared', async () => {
    const noPool = setup({ item: cnbc, deps: { closes: () => Promise.resolve(null) } })
    expect(await noPool.answer('x')).toMatchObject({ status: 'matched', move: null })
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const failed = setup({
      item: cnbc,
      deps: { closes: () => Promise.reject(new Error('the multiplier of the mint is unknown')) },
    })
    expect(await failed.answer('x')).toMatchObject({ status: 'matched', move: null })
  })

  it('does not read a canonical id of an entity as the canonical id of the item', async () => {
    const { answer } = setup({ item: bloomberg })
    const found = await answer('x')
    expect(found.status === 'matched' && found.earliest.canonicalId).toBeNull()
  })
})
