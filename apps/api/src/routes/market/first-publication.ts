import type { FirstPublication } from '@angler-pocket/shared'
import { Hono } from 'hono'
import { z } from 'zod'

import { normalizeUrl } from '../../first-publication/normalize-url'
import { upstreamErrors } from '../errors'

// A link that a phone shares is far shorter than this; a longer one is not a link of a news page.
const MAX_LINK_LENGTH = 2048

/**
 * What Angler holds about a link that a user shares, as the oldest publication of its story and the move since then.
 * `answer` is null in demo mode, which has no news archive to search. The link is looked up, never opened.
 */
export function firstPublicationRoutes(answer: ((key: string) => Promise<FirstPublication>) | null) {
  const routes = new Hono()

  routes.onError(upstreamErrors)

  routes.get('/news/first-publication', async (c) => {
    const link = z.string().trim().min(1).max(MAX_LINK_LENGTH).safeParse(c.req.query('url'))
    const key = link.success ? normalizeUrl(link.data) : null
    if (key === null) return c.json({ error: 'invalid_query' }, 400)
    return c.json<FirstPublication>(answer === null ? { status: 'unavailable' } : await answer(key))
  })

  return routes
}
