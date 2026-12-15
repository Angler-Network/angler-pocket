import { afterEach, describe, expect, it, vi } from 'vitest'

import { requestUrl, testConfig } from '../../test-support/helpers'
import { UpstreamError } from '../core/upstream'
import { z } from 'zod'

import { createAnglerClient, fetchAnglerPages } from './client'

const config = { ...testConfig, angler: { baseUrl: 'https://angler.example', apiKey: 'test-key' } }
const item = {
  id: 1,
  title: 't',
  importance_score: 10,
  published_at: '2026-12-08T10:00:00Z',
  source_id: 3,
  late: false,
  coins: ['SOL'],
  entities: [{ type: 'coin', name: 'Solana', symbol: 'SOL', canonical_id: 'SOL', role: 'primary', confidence: 0.99 }],
}

function client(respond: (request: Request) => Response) {
  const fetchImpl: typeof fetch = (input, init) => Promise.resolve(respond(new Request(input, init)))
  return createAnglerClient(config, fetchImpl)
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('createAnglerClient', () => {
  it('asks /v1/news for the coin with the bearer key and parses the items', async () => {
    let seen: Request | undefined
    const items = await client((request) => {
      seen = request
      return Response.json({ items: [item], next_cursor: 'abc' })
    }).latest('SOL', 5)

    expect(seen?.url).toBe('https://angler.example/v1/news?coin=SOL&limit=5')
    expect(seen?.headers.get('authorization')).toBe('Bearer test-key')
    expect(items).toHaveLength(1)
  })

  it('leaves out an item in a language that the app does not show, unless it has an English title', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
    const items = await client(() =>
      Response.json({
        items: [
          { ...item, id: 1, lang: 'en' },
          { ...item, id: 2, lang: 'zh' },
          { ...item, id: 3, lang: 'zh', translations: { en: { title: 'Translated' } } },
          { ...item, id: 4, lang: null },
          { ...item, id: 5, lang: 'EN' },
        ],
      }),
    ).latest('SOL', 5)
    expect(items.map((entry) => entry.id)).toEqual([1, 3, 4, 5])
    expect(log).toHaveBeenCalledWith(expect.stringContaining('1 of 5 items in another language'))
  })

  it('throws an UpstreamError on a failed status', async () => {
    await expect(client(() => new Response('no', { status: 429 })).latest('SOL', 5)).rejects.toBeInstanceOf(
      UpstreamError,
    )
  })

  it('reads an empty page, which Angler sends as null items, as no items', async () => {
    expect(await client(() => Response.json({ items: null })).latest('SOL', 5)).toEqual([])
  })

  it('skips an invalid item, counts it, and keeps the rest', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const items = await client(() => Response.json({ items: [{ id: 'x' }, item, null] })).latest('SOL', 5)
    expect(items.map((entry) => entry.id)).toEqual([1])
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('skipped 2 invalid items'))
  })

  it('reads null optional fields and drops a link that is not http', async () => {
    const [read] = await client(() =>
      Response.json({
        items: [{ ...item, url: 'javascript:alert(1)', coins: null, summary_short: null, translations: null }],
      }),
    ).latest('SOL', 5)
    expect(read?.url).toBeNull()
    expect(read?.coins).toBeNull()
  })

  // The live case of 9 December 2026: a horoscope of Jupiter in Leo is listed under JUP with the tag that a symbol found in the
  // text gets (0.9), while the tags of a model that is sure of the coin are 0.95 and more.
  describe('the confidence of the tag of the coin', () => {
    const tag = (symbol: string, confidence: number) => ({
      type: 'coin',
      name: symbol,
      symbol,
      canonical_id: symbol,
      confidence,
    })
    const items = [
      { ...item, id: 1, title: 'Virgo astrological prediction', coins: ['JUP'], entities: [tag('JUP', 0.9)] },
      {
        ...item,
        id: 2,
        title: 'Jupiter regains dominance',
        coins: ['SOL', 'JUP'],
        entities: [tag('SOL', 0.999), tag('JUP', 0.999)],
      },
      {
        ...item,
        id: 3,
        title: 'Only the other coin is sure',
        coins: ['SOL', 'JUP'],
        entities: [tag('SOL', 0.999), tag('JUP', 0.7)],
      },
      { ...item, id: 4, title: 'Listed, but not tagged', coins: ['JUP'], entities: [tag('SOL', 0.999)] },
      { ...item, id: 5, title: 'No tags at all', coins: ['JUP'], entities: null },
      { ...item, id: 6, title: 'At the floor', coins: ['JUP'], entities: [tag('jup', 0.95)] },
    ]

    it('keeps an item for the coin only when its tag of that coin is at or above the floor', async () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => undefined)
      const kept = await client(() => Response.json({ items })).latest('JUP', 10)
      expect(kept.map((entry) => entry.id)).toEqual([2, 6])
      expect(log).toHaveBeenCalledWith(expect.stringContaining('4 not sure enough'))
    })

    it('gives the items back without the tags', async () => {
      const [kept] = await client(() => Response.json({ items })).latest('JUP', 10)
      expect(kept).not.toHaveProperty('entities')
    })

    it('takes the floor from the config', async () => {
      const lax = createAnglerClient({ ...config, news: { ...config.news, minEntityConfidence: 0.5 } }, () =>
        Promise.resolve(Response.json({ items })),
      )
      expect((await lax.latest('JUP', 10)).map((entry) => entry.id)).toEqual([1, 2, 3, 6])
    })
  })
})

describe('fetchAnglerPages', () => {
  it('follows the cursor, asks for English pages of 200, and sends the cursor last', async () => {
    const urls: string[] = []
    const fetchImpl: typeof fetch = (input) => {
      urls.push(requestUrl(input).toString())
      const first = urls.length === 1
      return Promise.resolve(Response.json({ items: [{ id: urls.length }], next_cursor: first ? 'next' : null }))
    }
    const items = await fetchAnglerPages({
      config,
      fetchImpl,
      params: { from: 'x' },
      itemSchema: z.object({ id: z.number() }),
      maxPages: 5,
      label: 'test',
    })
    expect(items).toEqual([{ id: 1 }, { id: 2 }])
    expect(urls).toEqual([
      'https://angler.example/v1/news?limit=200&lang=en&from=x',
      'https://angler.example/v1/news?limit=200&lang=en&from=x&cursor=next',
    ])
  })
})
