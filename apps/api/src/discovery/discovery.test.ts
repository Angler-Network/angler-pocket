import { validate } from '@readme/openapi-parser'
import { stockSchema } from '@angler-pocket/shared'
import { Hono } from 'hono'
import { describe, expect, it, vi } from 'vitest'

import { createApp } from '../app'
import { unhandledError } from '../routes/errors'
import { testConfig } from '../testing'
import { openApiPath } from './openapi'
import { routeTable } from './route-table'

const app = createApp(testConfig)
const key = (method: string, path: string) => `${method} ${path}`

describe('the route table', () => {
  it('describes every route that the app registers, and only those', () => {
    const registered = app.routes
      .filter((route) => route.method !== 'ALL')
      .map((route) => key(route.method, route.path))
    expect([...new Set(registered)].sort()).toEqual(routeTable.map((route) => key(route.method, route.path)).sort())
  })
})

describe('the discovery documents, in demo mode', () => {
  it('lists every route in the index with a link to the guide and the OpenAPI document', async () => {
    const response = await app.request('/')
    expect(response.status).toBe(200)
    const index = (await response.json()) as { docs: string; openapi: string; attribution: string; routes: unknown[] }
    expect([index.docs, index.openapi]).toEqual(['/llms.txt', '/openapi.json'])
    expect(index.attribution).toContain('CoinGecko')
    expect(index.routes).toHaveLength(routeTable.length)
  })

  it('serves an OpenAPI document that validates and holds one operation for every route', async () => {
    const response = await app.request('/openapi.json')
    expect(response.status).toBe(200)
    const document = (await response.json()) as { paths: Record<string, Record<string, unknown>> }
    expect((await validate(structuredClone(document) as Parameters<typeof validate>[0])).valid).toBe(true)
    const operations = Object.entries(document.paths).flatMap(([path, methods]) =>
      Object.keys(methods).map((method) => key(method.toUpperCase(), path)),
    )
    expect(operations.sort()).toEqual(routeTable.map((route) => key(route.method, openApiPath(route.path))).sort())
  })

  it('serves a guide in Markdown with a curl for the data routes, against the public address', async () => {
    const response = await app.request('/llms.txt')
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/markdown')
    const guide = await response.text()
    expect(guide).toContain(`curl -s '${testConfig.publicUrl}/stocks/NVDA'`)
    expect(guide).toContain('CoinGecko')
    expect(guide.split('\n').length).toBeLessThan(60)
  })
})

describe('GET /stocks/:ticker in demo mode', () => {
  it('answers with the board entry and its stories since the close', async () => {
    const board = (await (await app.request('/after-hours/board')).json()) as { items: { ticker: string }[] }
    const ticker = board.items[0]?.ticker ?? ''
    const response = await app.request(`/stocks/${ticker}`)
    expect(response.status).toBe(200)
    const stock = stockSchema.parse(await response.json())
    expect(stock.stock.ticker).toBe(ticker)
    expect(stock.stories).toHaveLength(stock.stock.storiesSinceClose)
  })

  it('answers 404 JSON for a ticker that is not on the board', async () => {
    const response = await app.request('/stocks/ZZZZ')
    expect(response.status).toBe(404)
    expect(await response.json()).toEqual({ error: 'unknown_ticker' })
  })
})

describe('a route that fails', () => {
  it('answers JSON 500 and keeps the cause out of the body', async () => {
    const failing = new Hono().onError(unhandledError)
    failing.get('/boom', () => {
      throw new Error('secret detail')
    })
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const response = await failing.request('/boom')
    expect(response.status).toBe(500)
    const body = await response.text()
    expect(JSON.parse(body)).toMatchObject({ error: 'internal_error', docs: '/llms.txt' })
    expect(body).not.toContain('secret')
    error.mockRestore()
  })
})

describe('an unknown route', () => {
  it('answers JSON 404 that names the route and the guide', async () => {
    const response = await app.request('/nope')
    expect(response.status).toBe(404)
    expect(response.headers.get('content-type')).toContain('application/json')
    expect(await response.json()).toEqual({
      error: 'not_found',
      message: 'No route GET /nope. See /',
      docs: '/llms.txt',
    })
  })

  it('answers the same for a method that the path does not have', async () => {
    const response = await app.request('/after-hours', { method: 'POST' })
    expect(response.status).toBe(404)
    expect(await response.json()).toMatchObject({ error: 'not_found', message: 'No route POST /after-hours. See /' })
  })
})
