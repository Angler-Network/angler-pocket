import { solanaAddressSchema, type NewsFeed } from '@angler-pocket/shared'
import { Hono } from 'hono'
import { z } from 'zod'

import type { CoingeckoData } from '../coingecko'
import type { Config } from '../config'
import { createNewsDeps } from '../news/create-deps'
import { newsForMint, newsForSymbols } from '../news/service'
import { SYMBOL_PATTERN } from '../news/symbol'

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 50
const MAX_SYMBOLS = 10

const limitSchema = z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT)

const symbolsSchema = z
  .string()
  .transform((value) => [...new Set(value.split(',').map((symbol) => symbol.trim().toUpperCase()))])
  .pipe(z.array(z.string().regex(SYMBOL_PATTERN)).min(1).max(MAX_SYMBOLS))

export function newsRoutes(config: Config, coingecko: CoingeckoData) {
  const deps = createNewsDeps(config, coingecko)
  const app = new Hono()

  app.get('/news', async (c) => {
    const query = z.object({ symbols: symbolsSchema, limit: limitSchema }).safeParse(c.req.query())
    if (!query.success) return c.json({ error: 'invalid query' }, 400)
    return c.json<NewsFeed>(await newsForSymbols(deps, query.data.symbols, query.data.limit))
  })

  app.get('/tokens/:mint/news', async (c) => {
    const mint = solanaAddressSchema.safeParse(c.req.param('mint'))
    const limit = limitSchema.safeParse(c.req.query('limit'))
    if (!mint.success || !limit.success) return c.json({ error: 'invalid request' }, 400)
    const feed = await newsForMint(deps, mint.data, limit.data)
    if (!feed) return c.json({ error: 'unknown token' }, 404)
    return c.json<NewsFeed>(feed)
  })

  app.onError((_error, c) => c.json({ error: 'news upstream unavailable' }, 502))

  return app
}
