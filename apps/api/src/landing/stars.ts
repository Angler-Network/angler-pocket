import { z } from 'zod'

import type { Config } from '../core/config'
import { createRefreshing } from '../core/refreshing'
import { fetchJson, type Fetch } from '../core/upstream'
import { MS_PER_SECOND } from '../core/time'

const THOUSAND = 1000

const repoSchema = z.object({ stargazers_count: z.number().int().nonnegative() })

/** "999", "1k", "1.2k", "12.3k": the count of a star button, one decimal from a thousand up. */
export function formatStars(count: number): string {
  if (count < THOUSAND) return String(count)
  return `${(Math.floor(count / (THOUSAND / 10)) / 10).toString()}k`
}

/**
 * The stars of the repository, read from the GitHub REST API without a token and kept for `starsTtlSeconds`; a failed
 * refresh keeps the last count. Null when GitHub cannot be read and no count is kept: the button then shows no number.
 */
export function createGithubStars(
  { landing, upstreamTimeoutMs }: Pick<Config, 'landing' | 'upstreamTimeoutMs'>,
  fetchImpl: Fetch = fetch,
) {
  const stars = createRefreshing({
    label: 'github stars',
    ttlMs: landing.starsTtlSeconds * MS_PER_SECOND,
    build: async () => {
      const repo = await fetchJson({
        fetchImpl,
        service: 'github',
        url: new URL(landing.repoApiUrl),
        init: { headers: { accept: 'application/vnd.github+json' } },
        schema: repoSchema,
        timeoutMs: upstreamTimeoutMs,
      })
      return repo.stargazers_count
    },
  })
  return async (): Promise<number | null> => stars.get().catch(() => null)
}
