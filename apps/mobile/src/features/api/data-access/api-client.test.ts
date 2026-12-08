import { describe, expect, it, vi } from 'vitest'

import { ApiFailure, createApiClient, isRetryableFailure, unwrap } from './api-client'

const WALLET = '11111111111111111111111111111111'
const MINT = 'So11111111111111111111111111111111111111112'

const portfolio = {
  wallet: WALLET,
  totalValueUsd: 120.5,
  change24hUsd: -2.5,
  change24hPct: -2.03,
  holdings: [
    {
      mint: MINT,
      symbol: 'SOL',
      name: 'Solana',
      logoUrl: null,
      amount: 1.5,
      priceUsd: null,
      valueUsd: null,
      change24hPct: null,
    },
  ],
  updatedAt: '2026-12-08T10:00:00.000Z',
}

function clientReplying(respond: () => Response | Promise<Response>) {
  const fetchImpl = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(() => Promise.resolve(respond()))
  return { client: createApiClient({ baseUrl: 'http://api.test', timeoutMs: 1000, fetchImpl }), fetchImpl }
}

describe('api client getPortfolio', () => {
  it('parses a good response, keeping unpriced holdings as null', async () => {
    const { client, fetchImpl } = clientReplying(() => Response.json(portfolio))
    const result = await client.getPortfolio(WALLET)
    expect(result).toEqual({ ok: true, data: portfolio })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(`http://api.test/portfolio/${WALLET}`)
  })

  it('rejects a body that breaks the contract', async () => {
    const broken = { ...portfolio, holdings: [{ ...portfolio.holdings[0], amount: 'lots' }] }
    const { client } = clientReplying(() => Response.json(broken))
    expect(await client.getPortfolio(WALLET)).toEqual({ ok: false, error: { kind: 'invalid_response' } })
  })

  it('rejects a 200 that is not JSON', async () => {
    const { client } = clientReplying(() => new Response('<html>', { status: 200 }))
    expect(await client.getPortfolio(WALLET)).toEqual({ ok: false, error: { kind: 'invalid_response' } })
  })

  it('maps the API error codes to typed errors', async () => {
    const invalid = clientReplying(() => Response.json({ error: 'invalid_wallet' }, { status: 400 }))
    expect(await invalid.client.getPortfolio('nope')).toEqual({ ok: false, error: { kind: 'invalid_wallet' } })

    const upstream = clientReplying(() => Response.json({ error: 'upstream_unavailable' }, { status: 502 }))
    expect(await upstream.client.getPortfolio(WALLET)).toEqual({ ok: false, error: { kind: 'upstream_unavailable' } })
  })

  it('keeps the status of an error it does not know', async () => {
    const { client } = clientReplying(() => new Response('boom', { status: 500 }))
    expect(await client.getPortfolio(WALLET)).toEqual({ ok: false, error: { kind: 'http', status: 500 } })
  })

  it('turns a network failure into a typed error instead of throwing', async () => {
    const fetchImpl = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(() =>
      Promise.reject(new TypeError('Network request failed')),
    )
    const client = createApiClient({ baseUrl: 'http://api.test', timeoutMs: 1000, fetchImpl })
    expect(await client.getPortfolio(WALLET)).toEqual({ ok: false, error: { kind: 'network' } })
  })

  it('aborts a request that outlives the timeout', async () => {
    const fetchImpl = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
        }),
    )
    const client = createApiClient({ baseUrl: 'http://api.test', timeoutMs: 10, fetchImpl })
    expect(await client.getPortfolio(WALLET)).toEqual({ ok: false, error: { kind: 'network' } })
  })
})

const newsFeed = {
  items: [
    {
      id: 'n1',
      title: 'Solana ETF inflows rise',
      summary: null,
      url: 'https://example.com/a',
      source: 'Example',
      coins: ['SOL'],
      importance: 80,
      publishedAt: '2026-12-08T08:00:00.000Z',
      reaction: { mint: MINT, priceAtPublishUsd: 140, priceNowUsd: 147, changePct: 5 },
    },
  ],
  nextCursor: null,
}

describe('api client getHealth', () => {
  it('reads the demo flag', async () => {
    const { client, fetchImpl } = clientReplying(() => Response.json({ status: 'ok', demo: true }))
    expect(await client.getHealth()).toEqual({ ok: true, data: { status: 'ok', demo: true } })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('http://api.test/health')
  })

  it('rejects an answer without the flag', async () => {
    const { client } = clientReplying(() => Response.json({ status: 'ok' }))
    expect(await client.getHealth()).toEqual({ ok: false, error: { kind: 'invalid_response' } })
  })
})

describe('api client getNews', () => {
  it('asks for the mints, comma separated, with the limit, and parses the feed', async () => {
    const { client, fetchImpl } = clientReplying(() => Response.json(newsFeed))
    expect(await client.getNews([MINT, WALLET], 50)).toEqual({ ok: true, data: newsFeed })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(`http://api.test/news?mints=${MINT},${WALLET}&limit=50`)
  })

  it('accepts an item without a reaction or a link', async () => {
    const bare = { ...newsFeed, items: [{ ...newsFeed.items[0], reaction: null, url: null }] }
    const { client } = clientReplying(() => Response.json(bare))
    expect(await client.getNews([MINT], 50)).toEqual({ ok: true, data: bare })
  })

  it('rejects a feed whose link is not http or https', async () => {
    const unsafe = { ...newsFeed, items: [{ ...newsFeed.items[0], url: 'javascript:alert(1)' }] }
    const { client } = clientReplying(() => Response.json(unsafe))
    expect(await client.getNews([MINT], 50)).toEqual({ ok: false, error: { kind: 'invalid_response' } })
  })

  it('rejects a reaction that does not name its token', async () => {
    const anonymous = {
      ...newsFeed,
      items: [{ ...newsFeed.items[0], reaction: { priceAtPublishUsd: 1, priceNowUsd: 2, changePct: 100 } }],
    }
    const { client } = clientReplying(() => Response.json(anonymous))
    expect(await client.getNews([MINT], 50)).toEqual({ ok: false, error: { kind: 'invalid_response' } })
  })
})

describe('unwrap and isRetryable', () => {
  it('returns the data of a success and throws the typed error of a failure', () => {
    expect(unwrap({ ok: true, data: 7 })).toBe(7)
    expect(() => unwrap({ ok: false, error: { kind: 'network' } })).toThrow(ApiFailure)
    try {
      unwrap({ ok: false, error: { kind: 'http', status: 500 } })
    } catch (error) {
      expect(error).toBeInstanceOf(ApiFailure)
      expect((error as ApiFailure).error).toEqual({ kind: 'http', status: 500 })
    }
  })

  it('does not retry an invalid wallet but retries an outage', () => {
    expect(isRetryableFailure(new ApiFailure({ kind: 'invalid_wallet' }))).toBe(false)
    expect(isRetryableFailure(new ApiFailure({ kind: 'network' }))).toBe(true)
    expect(isRetryableFailure(new ApiFailure({ kind: 'upstream_unavailable' }))).toBe(true)
  })

  it('does not retry an error that is not a typed API failure', () => {
    expect(isRetryableFailure(new Error('Missing queryFn'))).toBe(false)
    expect(isRetryableFailure(undefined)).toBe(false)
  })
})

const candle = { time: 1_765_000_000, open: 1, high: 2, low: 0.5, close: 1.5, volume: 10 }

describe('api client getOhlcv', () => {
  it('asks for the timeframe and parses the candles', async () => {
    const { client, fetchImpl } = clientReplying(() => Response.json([candle]))
    expect(await client.getOhlcv(MINT, '7d')).toEqual({ ok: true, data: [candle] })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(`http://api.test/tokens/${MINT}/ohlcv?timeframe=7d`)
  })

  it('rejects a candle that breaks the contract', async () => {
    const { client } = clientReplying(() => Response.json([{ ...candle, close: 'high' }]))
    expect(await client.getOhlcv(MINT, '24h')).toEqual({ ok: false, error: { kind: 'invalid_response' } })
  })

  it('keeps the 404 of a token with no market', async () => {
    const { client } = clientReplying(() => Response.json({ error: 'no_market' }, { status: 404 }))
    expect(await client.getOhlcv(MINT, '24h')).toEqual({ ok: false, error: { kind: 'http', status: 404 } })
  })
})

describe('api client getTokenNews', () => {
  const item = {
    id: 'n1',
    title: 'Listing announced',
    summary: null,
    url: 'https://example.com/n1',
    source: 'Example',
    coins: ['SOL'],
    importance: 70,
    publishedAt: '2026-12-08T10:00:00.000Z',
    reaction: { mint: MINT, priceAtPublishUsd: 100, priceNowUsd: 110, changePct: 10 },
  }

  it('parses a feed with a price reaction', async () => {
    const feed = { items: [item], nextCursor: null }
    const { client, fetchImpl } = clientReplying(() => Response.json(feed))
    expect(await client.getTokenNews(MINT)).toEqual({ ok: true, data: feed })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(`http://api.test/tokens/${MINT}/news`)
  })

  it('accepts an item whose price reaction is unknown', async () => {
    const feed = { items: [{ ...item, reaction: null }], nextCursor: null }
    const { client } = clientReplying(() => Response.json(feed))
    expect(await client.getTokenNews(MINT)).toEqual({ ok: true, data: feed })
  })

  it('rejects an item with an invalid importance', async () => {
    const feed = { items: [{ ...item, importance: 400 }], nextCursor: null }
    const { client } = clientReplying(() => Response.json(feed))
    expect(await client.getTokenNews(MINT)).toEqual({ ok: false, error: { kind: 'invalid_response' } })
  })
})

describe('api client getAlerts', () => {
  const alert = {
    id: 'n1',
    mint: MINT,
    symbol: 'SOL',
    title: 'Listing announced',
    url: null,
    publishedAt: '2026-12-08T10:00:00.000Z',
    changePct: 3.2,
  }

  it('sends the wallet and the since time and parses the alerts', async () => {
    const { client, fetchImpl } = clientReplying(() => Response.json({ items: [alert] }))
    const since = new Date('2026-12-08T09:00:00.000Z')
    expect(await client.getAlerts(WALLET, since)).toEqual({ ok: true, data: { items: [alert] } })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(
      `http://api.test/alerts?wallet=${WALLET}&since=2026-12-08T09%3A00%3A00.000Z`,
    )
  })

  it('rejects an alert without a price move', async () => {
    const { changePct: _omitted, ...broken } = alert
    const { client } = clientReplying(() => Response.json({ items: [broken] }))
    expect(await client.getAlerts(WALLET, new Date(0))).toEqual({ ok: false, error: { kind: 'invalid_response' } })
  })
})

describe('api client getAfterHours', () => {
  // The shape of the contract (afterHoursFeedSchema), written out here because the route may not be live yet.
  const feed = {
    items: [
      {
        id: 'n1',
        title: 'Nvidia news on a Saturday',
        summary: null,
        url: 'https://example.com/a',
        source: 'Example Wire',
        publishedAt: '2026-12-05T15:00:00.000Z',
        ticker: 'NVDA',
        company: 'NVIDIA',
        closedAtPublish: true,
        market: {
          exchange: 'XNAS',
          isOpen: false,
          lastCloseAt: '2026-12-04T21:00:00.000Z',
          nextOpenAt: '2026-12-07T14:30:00.000Z',
        },
        token: {
          mint: MINT,
          symbol: 'NVDAx',
          name: 'NVIDIA xStock',
          issuer: 'xstocks-ecosystem',
          logoUrl: null,
          priceUsd: 140.2,
          liquidityUsd: null,
        },
        closeBeforePublishAt: '2026-12-04T21:00:00.000Z',
        moveSinceClosePct: 1.2,
        moveSincePublishPct: null,
      },
    ],
    asOf: '2026-12-06T10:00:00.000Z',
  }

  it('parses the feed, keeping unknown moves and liquidity as null', async () => {
    const { client, fetchImpl } = clientReplying(() => Response.json(feed))
    expect(await client.getAfterHours()).toEqual({ ok: true, data: feed })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('http://api.test/after-hours')
  })

  it('rejects an item whose token has no Solana mint', async () => {
    const broken = { ...feed, items: [{ ...feed.items[0], token: { ...feed.items[0]?.token, mint: 'NVDA' } }] }
    const { client } = clientReplying(() => Response.json(broken))
    expect(await client.getAfterHours()).toEqual({ ok: false, error: { kind: 'invalid_response' } })
  })
})

describe('api client postSwap', () => {
  const request = { taker: WALLET, mint: MINT, side: 'buy', amount: '10' } as const
  const response = {
    quote: {
      spendMint: MINT,
      receiveMint: WALLET,
      spendAmount: 10,
      receiveAmount: 0.07,
      minReceiveAmount: 0.069,
      slippageBps: 50,
      priceImpactPct: 0.01,
      highPriceImpact: false,
      route: ['Raydium'],
    },
    transaction: 'AQID',
    ttlSeconds: 30,
    minContextSlot: 99,
  }

  it('posts the request as JSON and parses the answer', async () => {
    const { client, fetchImpl } = clientReplying(() => Response.json(response))
    expect(await client.postSwap(request)).toEqual({ ok: true, data: response })
    const [url, init] = fetchImpl.mock.calls[0] ?? []
    expect(url).toBe('http://api.test/swap')
    expect(init?.method).toBe('POST')
    expect(JSON.parse(init?.body as string)).toEqual(request)
  })

  it('maps the refusals of the backend to typed errors the user can act on', async () => {
    const noRoute = clientReplying(() => Response.json({ error: 'no_route' }, { status: 422 }))
    expect(await noRoute.client.postSwap(request)).toEqual({ ok: false, error: { kind: 'no_route' } })
    const impact = clientReplying(() => Response.json({ error: 'price_impact_too_high' }, { status: 422 }))
    expect(await impact.client.postSwap(request)).toEqual({ ok: false, error: { kind: 'price_impact_too_high' } })
    const busy = clientReplying(() => Response.json({ error: 'busy' }, { status: 429 }))
    expect(await busy.client.postSwap(request)).toEqual({ ok: false, error: { kind: 'busy' } })
    const limited = clientReplying(() => Response.json({ error: 'rate_limited' }, { status: 429 }))
    expect(await limited.client.postSwap(request)).toEqual({ ok: false, error: { kind: 'busy' } })
    const unsupported = clientReplying(() => Response.json({ error: 'unsupported_mint' }, { status: 422 }))
    expect(await unsupported.client.postSwap(request)).toEqual({ ok: false, error: { kind: 'unsupported_token' } })
    const unknown = clientReplying(() => Response.json({ error: 'unknown_mint' }, { status: 400 }))
    expect(await unknown.client.postSwap(request)).toEqual({ ok: false, error: { kind: 'invalid_swap' } })
  })

  it('rejects a transaction that is not base64', async () => {
    const { client } = clientReplying(() => Response.json({ ...response, transaction: 'not base64!' }))
    expect(await client.postSwap(request)).toEqual({ ok: false, error: { kind: 'invalid_response' } })
  })
})
