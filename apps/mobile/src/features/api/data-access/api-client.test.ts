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
    expect(await client.getPortfolio(WALLET)).toEqual({ ok: false, error: { kind: 'timeout' } })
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
})

describe('api client getNews', () => {
  it('asks for the mints, comma separated, with the limit, and parses the feed', async () => {
    const { client, fetchImpl } = clientReplying(() => Response.json(newsFeed))
    expect(await client.getNews([MINT, WALLET], 50)).toEqual({ ok: true, data: newsFeed })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(`http://api.test/news?mints=${MINT},${WALLET}&limit=50`)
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

  // A dead server answers nothing: a retry after the timeout kept the loading state up for twice the timeout.
  it('does not retry a request that timed out', () => {
    expect(isRetryableFailure(new ApiFailure({ kind: 'timeout' }))).toBe(false)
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
          lastOpenAt: '2026-12-04T14:30:00.000Z',
          nextOpenAt: '2026-12-07T14:30:00.000Z',
          nextCloseAt: '2026-12-07T21:00:00.000Z',
        },
        token: {
          mint: MINT,
          symbol: 'NVDAx',
          name: 'NVIDIA xStock',
          issuer: 'xstocks-ecosystem',
          logoUrl: null,
          priceUsd: 140.2,
          rawPriceUsd: null,
          multiplier: 1,
          multiplierSource: 'none',
          liquidityUsd: null,
        },
        closeBeforePublishAt: '2026-12-04T21:00:00.000Z',
        priceAtLastCloseUsd: 100,
        moveSinceLastClosePct: 1.3,
        moveSinceClosePct: 1.2,
        moveSincePublishPct: null,
        moveToOpenPct: null,
        moveSessionPct: null,
        thinLiquidity: false,
      },
    ],
    unreliable: [],
    asOf: '2026-12-06T10:00:00.000Z',
  }

  it('parses the feed, keeping unknown moves and liquidity as null', async () => {
    const { client, fetchImpl } = clientReplying(() => Response.json(feed))
    expect(await client.getAfterHours()).toEqual({ ok: true, data: feed })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('http://api.test/after-hours')
  })
})

describe('api client postSwap', () => {
  const request = { taker: WALLET, mint: MINT, side: 'buy', amount: '10' } as const

  // Each code of the backend has its own message in the app, so a code that maps to the wrong kind shows the wrong advice.
  it.each([
    ['no_route', 422, 'no_route'],
    ['price_impact_too_high', 422, 'price_impact_too_high'],
    ['insufficient_funds', 422, 'insufficient_funds'],
    ['insufficient_sol', 422, 'insufficient_sol'],
    ['route_refused', 422, 'route_refused'],
    ['busy', 429, 'busy'],
    ['rate_limited', 429, 'rate_limited'],
    ['unsupported_mint', 422, 'unsupported_token'],
    ['unknown_mint', 400, 'invalid_swap'],
  ])('maps the code %s to the error kind %s', async (code, status, kind) => {
    const { client } = clientReplying(() => Response.json({ error: code }, { status }))
    expect(await client.postSwap(request)).toEqual({ ok: false, error: { kind } })
  })

  it('keeps the quote that comes with a refusal for a wallet that cannot pay', async () => {
    const quote = {
      spendMint: MINT,
      receiveMint: WALLET,
      spendAmount: 10,
      receiveAmount: 0.07,
      minReceiveAmount: 0.069,
      slippageBps: 50,
      priceImpactPct: 0.35,
      highPriceImpact: false,
      route: ['Raydium'],
    }
    const { client } = clientReplying(() => Response.json({ error: 'insufficient_funds', quote }, { status: 422 }))
    expect(await client.postSwap(request)).toEqual({ ok: false, error: { kind: 'insufficient_funds', quote } })
  })

  it('drops a quote that does not match the schema', async () => {
    const { client } = clientReplying(() =>
      Response.json({ error: 'insufficient_funds', quote: { spendAmount: 'ten' } }, { status: 422 }),
    )
    expect(await client.postSwap(request)).toEqual({ ok: false, error: { kind: 'insufficient_funds' } })
  })
})

describe('api client getEarningsEvents', () => {
  const body = {
    events: [
      {
        ticker: 'NVDA',
        company: 'NVIDIA',
        releasedAt: '2026-12-08T21:20:00.000Z',
        endsAt: '2026-12-09T14:30:00.000Z',
        filingUrl: 'https://www.sec.gov/Archives/example',
        token: {
          mint: MINT,
          symbol: 'NVDAx',
          name: 'NVIDIA xStock',
          issuer: 'xstocks-ecosystem',
          logoUrl: null,
          priceUsd: 182.4,
          rawPriceUsd: null,
          multiplier: 1,
          multiplierSource: 'none',
          liquidityUsd: null,
        },
        priceAtReleaseUsd: null,
        moveSinceReleasePct: null,
      },
    ],
    unavailable: ['AMD'],
    asOf: '2026-12-08T22:00:00.000Z',
  }

  it.each([
    ['a good body, unknown price and move as null', body, true],
    ['a body that breaks the contract', { ...body, events: [{ ...body.events[0], endsAt: 'tomorrow' }] }, false],
  ])('parses %s', async (_name, reply, ok) => {
    const { client, fetchImpl } = clientReplying(() => Response.json(reply))
    const result = await client.getEarningsEvents(['NVDA', 'BRK/B'])
    expect(result.ok).toBe(ok)
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('http://api.test/earnings-events?tickers=NVDA,BRK%2FB')
  })
})

describe('api client board and search', () => {
  const entry = {
    ticker: 'AAPL',
    company: 'Apple',
    logoUrl: null,
    token: {
      mint: MINT,
      symbol: 'AAPLx',
      name: 'Apple xStock',
      issuer: 'xstocks-ecosystem',
      logoUrl: null,
      priceUsd: 250,
      rawPriceUsd: 250,
      multiplier: 1,
      multiplierSource: 'none',
      liquidityUsd: 1_000_000,
    },
    priceAtLastCloseUsd: 248,
    moveSinceLastClosePct: 0.8,
    series: [248, 249, 250],
    storiesSinceClose: 1,
    allVenues: null,
    deepPool: true,
  }
  const market = {
    exchange: 'XNYS',
    isOpen: false,
    lastCloseAt: '2026-12-11T21:00:00.000Z',
    lastOpenAt: '2026-12-11T14:30:00.000Z',
    nextOpenAt: '2026-12-14T14:30:00.000Z',
    nextCloseAt: '2026-12-14T21:00:00.000Z',
  }
  const board = { items: [entry], market, asOf: '2026-12-12T10:00:00.000Z', deepPoolUsd: 250_000 }

  it('reads the board from its own route', async () => {
    const { client, fetchImpl } = clientReplying(() => Response.json(board))
    expect(await client.getBoard()).toEqual({ ok: true, data: board })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('http://api.test/after-hours/board')
  })

  it('reads a board of a backend from before the deep-pool groups as one group', async () => {
    const { deepPool: _deepPool, ...olderEntry } = entry
    const { deepPoolUsd: _level, ...older } = { ...board, items: [olderEntry] }
    const result = await clientReplying(() => Response.json(older)).client.getBoard()
    expect(result).toEqual({ ok: true, data: { ...board, deepPoolUsd: null } })
  })

  it('rejects a board with a broken entry', async () => {
    const { client } = clientReplying(() => Response.json({ ...board, items: [{ ...entry, series: ['up'] }] }))
    expect(await client.getBoard()).toEqual({ ok: false, error: { kind: 'invalid_response' } })
  })

  it('keeps the 404 of a backend with no board route, for the app to fall back on', async () => {
    const { client } = clientReplying(() => new Response('not found', { status: 404 }))
    expect(await client.getBoard()).toEqual({ ok: false, error: { kind: 'http', status: 404 } })
  })

  it('asks for the first publication of a link with the link encoded, and reads the answers that have no story', async () => {
    const link = 'https://www.cnbc.com/2026/12/14/a.html?x=1&y=2'
    const none = { status: 'none', scope: { hours: 48, language: 'en' } }
    const { client, fetchImpl } = clientReplying(() => Response.json(none))
    expect(await client.getFirstPublication(link)).toEqual({ ok: true, data: none })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(`http://api.test/news/first-publication?url=${encodeURIComponent(link)}`)
    const unavailable = clientReplying(() => Response.json({ status: 'unavailable' }))
    expect(await unavailable.client.getFirstPublication(link)).toEqual({ ok: true, data: { status: 'unavailable' } })
    const wrong = clientReplying(() => Response.json({ status: 'matched' }))
    expect((await wrong.client.getFirstPublication(link)).ok).toBe(false)
  })

  it('searches with the query encoded, and reads a hit with no price', async () => {
    const results = { results: [{ ticker: 'BRK.B', company: 'Berkshire & Co', logoUrl: null, onBoard: false }] }
    const { client, fetchImpl } = clientReplying(() => Response.json(results))
    expect(await client.searchStocks('brk b&')).toEqual({ ok: true, data: results })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('http://api.test/stocks/search?q=brk%20b%26')
  })
})
