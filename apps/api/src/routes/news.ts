import { solanaAddressSchema, type NewsFeed } from '@angler-pocket/shared'
import { Hono } from 'hono'
import { z } from 'zod'

import type { CoingeckoData } from '../coingecko'
import type { Config } from '../config'
import { createNewsDeps } from '../news/create-deps'
import { DEFAULT_NEWS_LIMIT, MAX_NEWS_LIMIT, newsForMint, newsForMints, type NewsDeps } from '../news/service'
import { UpstreamError } from '../upstream'

const limitSchema = z.coerce.number().int().min(1).max(MAX_NEWS_LIMIT).default(DEFAULT_NEWS_LIMIT)

export function newsRoutes(
  config: Config,
  coingecko: CoingeckoData,
  deps: NewsDeps = createNewsDeps(config, coingecko),
) {
  // A wallet sends every mint it holds, at most as many as the portfolio prices; the feed covers `news.maxMints` of them.
  const mintsSchema = z
    .string()
    .transform((value) => [...new Set(value.split(',').map((mint) => mint.trim()))])
    .pipe(z.array(solanaAddressSchema).min(1).max(config.portfolio.maxTokens))
  const routes = new Hono()

  routes.onError((error, c) => {
    if (error instanceof UpstreamError) {
      console.warn(error.message, error.cause instanceof Error ? `(${error.cause.name}: ${error.cause.message})` : '')
      return c.json({ error: 'upstream_unavailable' }, 502)
    }
    throw error
  })

  routes.get('/news', async (c) => {
    const query = z.object({ mints: mintsSchema, limit: limitSchema }).safeParse(c.req.query())
    if (!query.success) return c.json({ error: 'invalid_query' }, 400)
    return c.json<NewsFeed>(await newsForMints(deps, query.data.mints, query.data.limit, config.news.maxMints))
  })

  routes.get('/tokens/:mint/news', async (c) => {
    const mint = solanaAddressSchema.safeParse(c.req.param('mint'))
    const limit = limitSchema.safeParse(c.req.query('limit'))
    if (!mint.success) return c.json({ error: 'invalid_mint' }, 400)
    if (!limit.success) return c.json({ error: 'invalid_query' }, 400)
    const feed = await newsForMint(deps, mint.data, limit.data)
    if (feed === null) return c.json({ error: 'unknown_token' }, 404)
    return c.json<NewsFeed>(feed)
  })

  return routes
}
