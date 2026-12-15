import { z } from 'zod'

import type { Config } from '../core/config'
import { createRefreshing } from '../core/refreshing'
import { fetchJson, type Fetch, UpstreamError } from '../core/upstream'
import { MS_PER_SECOND } from '../core/time'

// The APK for a phone: a Seeker and most Android phones are arm64.
const PHONE_APK = /-arm64-v8a\.apk$/

const releaseSchema = z.object({
  tag_name: z.string(),
  html_url: z.url(),
  published_at: z.iso.datetime().nullable(),
  assets: z.array(z.object({ name: z.string(), size: z.number().int().nonnegative(), browser_download_url: z.url() })),
})

export type LatestApk = {
  version: string
  sizeBytes: number
  url: string
  releaseUrl: string
  publishedAt: string | null
}

/** The arm64 APK of the latest published release, read from the GitHub REST API and kept for a few minutes. */
export function createLatestApk(
  { landing, upstreamTimeoutMs }: Pick<Config, 'landing' | 'upstreamTimeoutMs'>,
  fetchImpl: Fetch = fetch,
) {
  const latest = createRefreshing({
    label: 'latest release',
    ttlMs: landing.releaseTtlSeconds * MS_PER_SECOND,
    build: async (): Promise<LatestApk> => {
      const release = await fetchJson({
        fetchImpl,
        service: 'github',
        url: new URL(landing.releaseApiUrl),
        init: { headers: { accept: 'application/vnd.github+json' } },
        schema: releaseSchema,
        timeoutMs: upstreamTimeoutMs,
      })
      const apk = release.assets.find((asset) => PHONE_APK.test(asset.name))
      if (apk === undefined) throw new UpstreamError('github', 'the latest release has no arm64 APK')
      return {
        version: release.tag_name,
        sizeBytes: apk.size,
        url: apk.browser_download_url,
        releaseUrl: release.html_url,
        publishedAt: release.published_at,
      }
    },
  })
  /**
   * Null when GitHub cannot be read and nothing is kept yet: the page then links the releases page. The page may show a
   * release up to one lookup old; a download (`fresh`) waits for the lookup of an expired value, so it follows a new release.
   */
  return async ({ fresh = false }: { fresh?: boolean } = {}): Promise<LatestApk | null> =>
    (fresh ? latest.fresh() : latest.get()).catch(() => null)
}
