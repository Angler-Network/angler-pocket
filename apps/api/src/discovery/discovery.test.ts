import { validate } from '@readme/openapi-parser'
import { boardSchema, stockSchema } from '@angler-pocket/shared'
import { Hono } from 'hono'
import { describe, expect, it, vi } from 'vitest'

import { createApp } from '../app'
import type { Config } from '../core/config'
import { unhandledError } from '../routes/errors'
import { testConfig } from '../../test-support/helpers'
import { boardExample, stockExample } from './examples'
import { openApiPath } from './openapi-path'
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
    const index = (await response.json()) as {
      docs: string
      openapi: string
      attribution: string
      routes: unknown[]
      appRoutes: string[]
    }
    expect([index.docs, index.openapi]).toEqual(['/llms.txt', '/openapi.json'])
    expect(index.attribution).toContain('CoinGecko')
    expect(index.routes).toHaveLength(routeTable.filter((route) => route.plumbing !== true).length)
    expect(JSON.stringify(index.routes)).not.toMatch(/\/rpc|\/swap/)
    expect(JSON.stringify(index.routes)).toContain('/stocks/{ticker}')
    // The routes of the app are named, so the index and the OpenAPI document do not seem to disagree.
    expect(index.appRoutes).toContain('POST /swap')
    expect(index.routes.length + index.appRoutes.length).toBe(routeTable.length)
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

  it('describes the media of every answer, the failures that every route can have, and an example of the main ones', async () => {
    const document = (await (await app.request('/openapi.json')).json()) as {
      servers: { url: string }[]
      paths: Record<
        string,
        Record<
          string,
          {
            responses: Record<
              string,
              { content?: Record<string, { schema: { type?: string; format?: string }; example?: unknown }> }
            >
          }
        >
      >
    }
    expect(document.servers).toEqual([{ url: 'http://localhost' }])
    expect(document.paths['/']?.get?.responses['200']?.content?.['application/json']?.schema.type).toBe('object')
    expect(document.paths['/app-icon.png']?.get?.responses['200']?.content?.['image/png']?.schema).toEqual({
      type: 'string',
      format: 'binary',
    })
    for (const methods of Object.values(document.paths))
      for (const operation of Object.values(methods)) expect(Object.keys(operation.responses)).toContain('500')
    expect(document.paths['/after-hours/board']?.get?.responses['429']).toBeDefined()
    expect(document.paths['/health']?.get?.responses['429']).toBeUndefined()
    const examples = [
      document.paths['/after-hours/board']?.get?.responses['200']?.content?.['application/json']?.example,
      document.paths['/stocks/{ticker}']?.get?.responses['200']?.content?.['application/json']?.example,
    ]
    expect(examples).toEqual([boardExample, stockExample])
    expect(boardSchema.safeParse(boardExample).success).toBe(true)
    expect(stockSchema.safeParse(stockExample).success).toBe(true)
  })

  it('serves a guide in Markdown with a curl for the data routes, and only names the relay and the swap', async () => {
    const response = await app.request('/llms.txt')
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toContain('text/markdown')
    const guide = await response.text()
    expect(guide).toContain("curl -s 'http://localhost/stocks/NVDA'")
    expect(guide).toContain('`GET /stocks/{ticker}`')
    expect(guide).not.toMatch(/:ticker|curl[^\n]*\/(rpc|swap)/)
    expect(guide).toContain('`POST /swap`')
    expect(guide).toContain('CoinGecko')
    expect(guide.split('\n').length).toBeLessThan(60)
  })
})

describe('the address in the documents', () => {
  const guideOf = async (config: Config, headers: Record<string, string> = {}) =>
    (await createApp(config).request('/llms.txt', { headers })).text()
  const proxied = { 'x-forwarded-proto': 'https', 'x-forwarded-host': 'api.example.com' }

  it('is the address of the request when nothing is set, and never a host of the repository', async () => {
    expect(await guideOf(testConfig)).toContain("'http://localhost/health'")
    expect(await guideOf(testConfig, proxied)).toContain("'http://localhost/health'")
  })

  it('is PUBLIC_API_URL when it is set', async () => {
    expect(await guideOf({ ...testConfig, publicUrl: 'https://api.example.org' })).toContain(
      "'https://api.example.org/health'",
    )
  })

  it('follows the proxy only when the app trusts one', async () => {
    const trusting = { ...testConfig, rateLimit: { ...testConfig.rateLimit, proxyHops: 1 } }
    expect(await guideOf(trusting, proxied)).toContain("'https://api.example.com/health'")
    expect(await guideOf(trusting, { 'x-forwarded-host': 'evil.example/# injected' })).toContain(
      "'http://localhost/health'",
    )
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
