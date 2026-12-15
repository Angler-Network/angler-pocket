import { describe, expect, it, vi } from 'vitest'

import { jsonResponse, requestUrl, testConfig } from '../../test-support/helpers'
import { createAnglerEquityNews } from './equity-news'

const config = { ...testConfig, angler: { baseUrl: 'https://angler.test', apiKey: 'angler-key' } }

const raw = (id: number, entities: unknown[]) => ({
  id,
  title: `News ${id}`,
  url: 'https://news.test/a',
  importance_score: 60,
  published_at: '2026-12-08T10:00:00Z',
  entities,
})
const equity = {
  type: 'equity',
  name: 'NVIDIA',
  canonical_id: 'NVDA',
  role: 'primary',
  confidence: 0.99,
  stable: false,
}
const person = { type: 'person', name: 'Someone', canonical_id: 'someone', confidence: 0.9 }

describe('Angler equity news', () => {
  it('follows the cursor until the limit and keeps the items that have an equity entity', async () => {
    const pages = [
      { items: [raw(1, [equity, person]), raw(2, [person])], next_cursor: 'c1' },
      { items: [raw(3, [equity]), raw(4, [equity])], next_cursor: 'c2' },
      { items: [raw(5, [equity])], next_cursor: null },
    ]
    const fetchImpl = vi.fn((input: Parameters<typeof fetch>[0]) => {
      const cursor = requestUrl(input).searchParams.get('cursor')
      return Promise.resolve(jsonResponse(pages[cursor === null ? 0 : cursor === 'c1' ? 1 : 2]))
    })
    const items = await createAnglerEquityNews(config, fetchImpl).latest(new Date('2026-12-03T00:00:00Z'), 3)

    expect(items.map((item) => item.id)).toEqual([1, 3, 4])
    expect(items[0]?.entities).toEqual([
      { type: 'equity', name: 'NVIDIA', canonical_id: 'NVDA', role: 'primary', confidence: 0.99 },
    ])
    expect(fetchImpl).toHaveBeenCalledTimes(2)
    const first = requestUrl(fetchImpl.mock.calls[0]?.[0] ?? '')
    expect(Object.fromEntries(first.searchParams)).toEqual({
      limit: '200',
      lang: 'en',
      from: '2026-12-03T00:00:00.000Z',
      min_importance: String(config.afterHours.minImportance),
    })
  })

  it('stops when the last page has no cursor, and skips an entity or an item that does not fit', async () => {
    const odd = { type: 'equity', name: 'No ticker' }
    const body = { items: [raw(1, [odd, equity]), { id: 'bad' }], next_cursor: null }
    const fetchImpl = vi.fn(() => Promise.resolve(jsonResponse(body)))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const items = await createAnglerEquityNews(config, fetchImpl).latest(new Date(0), 500)
    expect(items.map((item) => item.entities.map((entity) => entity.canonical_id))).toEqual([['NVDA']])
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })

  it('always asks for a full page, then cuts the items to the limit', async () => {
    const fetchImpl = vi.fn<typeof fetch>(() =>
      Promise.resolve(
        jsonResponse({ items: [raw(1, [equity]), raw(2, [equity]), raw(3, [equity])], next_cursor: 'c' }),
      ),
    )
    const items = await createAnglerEquityNews(config, fetchImpl).latest(new Date(0), 2)
    expect(items.map((item) => item.id)).toEqual([1, 2])
    expect(requestUrl(fetchImpl.mock.calls[0]?.[0] ?? '').searchParams.get('limit')).toBe('200')
  })

  it('stops at the page cap when the cursor never ends', async () => {
    const fetchImpl = vi.fn(() => Promise.resolve(jsonResponse({ items: [raw(1, [person])], next_cursor: 'same' })))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    await createAnglerEquityNews(config, fetchImpl).latest(new Date(0), 500)
    expect(fetchImpl).toHaveBeenCalledTimes(config.afterHours.maxPages)
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('stopped at'))
    warn.mockRestore()
  })
})
