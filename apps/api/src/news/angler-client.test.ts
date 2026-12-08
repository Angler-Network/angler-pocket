import { describe, expect, it } from 'vitest'

import { AnglerError, createAnglerClient } from './angler-client'

const page = {
  items: [{ id: 1, title: 't', importance_score: 10, published_at: '2026-12-08T10:00:00Z', source_id: 3, late: false }],
  next_cursor: 'abc',
}

function client(respond: (request: Request) => Response) {
  const fetchImpl: typeof fetch = (input, init) => Promise.resolve(respond(new Request(input, init)))
  return createAnglerClient({ baseUrl: 'https://angler.example', apiKey: 'test-key', fetchImpl })
}

describe('createAnglerClient', () => {
  it('asks /v1/news for the coin with the bearer key and parses the items', async () => {
    let seen: Request | undefined
    const items = await client((request) => {
      seen = request
      return Response.json(page)
    }).latest('SOL', 5)

    expect(seen?.url).toBe('https://angler.example/v1/news?coin=SOL&limit=5')
    expect(seen?.headers.get('authorization')).toBe('Bearer test-key')
    expect(items).toHaveLength(1)
  })

  it('throws AnglerError on a failed status', async () => {
    await expect(client(() => new Response('no', { status: 429 })).latest('SOL', 5)).rejects.toEqual(
      new AnglerError(429),
    )
  })

  it('reads an empty page, which Angler sends as null items, as no items', async () => {
    expect(await client(() => Response.json({ items: null })).latest('SOL', 5)).toEqual([])
  })

  it('rejects a body that does not match the schema', async () => {
    await expect(client(() => Response.json({ items: [{ id: 'x' }] })).latest('SOL', 5)).rejects.toThrow()
  })
})
