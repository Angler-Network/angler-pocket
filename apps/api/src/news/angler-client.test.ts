import { afterEach, describe, expect, it, vi } from 'vitest'

import { testConfig } from '../testing'
import { UpstreamError } from '../upstream'
import { createAnglerClient } from './angler-client'

const config = { ...testConfig, angler: { baseUrl: 'https://angler.example', apiKey: 'test-key' } }
const item = {
  id: 1,
  title: 't',
  importance_score: 10,
  published_at: '2026-12-08T10:00:00Z',
  source_id: 3,
  late: false,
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

  it('throws an UpstreamError on a failed status', async () => {
    await expect(client(() => new Response('no', { status: 429 })).latest('SOL', 5)).rejects.toBeInstanceOf(
      UpstreamError,
    )
  })

  it('reads an empty page, which Angler sends as null items, as no items', async () => {
    expect(await client(() => Response.json({ items: null })).latest('SOL', 5)).toEqual([])
  })

  it('rejects a body that has no item list', async () => {
    await expect(client(() => Response.json({ things: [] })).latest('SOL', 5)).rejects.toBeInstanceOf(UpstreamError)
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
})
