import { smartWalletSchema, type SmartWallets } from '@angler-pocket/shared'
import { z } from 'zod'

import type { Config } from '../core/config'
import { createRefreshing } from '../core/refreshing'
import { fetchJson, type Fetch } from '../core/upstream'
import { MS_PER_SECOND } from '../core/time'

const SERVICE = 'movers'
const TRACK_RECORD_PATH = '/api/wallets/track-record'

/** One page of the Movers answer: the wallets, and the offset of the next page (null on the last). */
const pageSchema = z.object({
  wallets: z.array(smartWalletSchema),
  nextOffset: z.number().int().nonnegative().nullable(),
})

type Settings = Pick<Config['smartWallets'], 'moversBaseUrl' | 'maxWallets' | 'pageSize'>

export type TrackRecord = { get(): Promise<SmartWallets> }

/**
 * Reads the pages of the Movers endpoint, the likely market makers too (the app hides them by default and offers a
 * switch), up to `maxWallets`. The answer is checked with the shared schema here and nowhere else.
 */
export async function fetchTrackRecord(
  { moversBaseUrl, maxWallets, pageSize }: Settings,
  timeoutMs: number,
  fetchImpl: Fetch = fetch,
): Promise<SmartWallets> {
  const wallets: SmartWallets = []
  let offset: number | null = 0
  while (offset !== null && wallets.length < maxWallets) {
    const url = new URL(TRACK_RECORD_PATH, moversBaseUrl)
    url.searchParams.set('includeMarketMakers', 'true')
    url.searchParams.set('limit', String(pageSize))
    url.searchParams.set('offset', String(offset))
    const page = await fetchJson({ fetchImpl, service: SERVICE, url, schema: pageSchema, timeoutMs })
    wallets.push(...page.wallets)
    offset = page.wallets.length === 0 ? null : page.nextOffset
  }
  return wallets.slice(0, maxWallets)
}

/**
 * The track records, kept for `ttlSeconds`. When Movers fails, the last good copy is served. Only a start with Movers
 * down has nothing to serve and fails the request.
 */
export function createTrackRecord(
  settings: Settings & Pick<Config['smartWallets'], 'ttlSeconds'>,
  timeoutMs: number,
  fetchImpl: Fetch = fetch,
  now: () => number = Date.now,
): TrackRecord {
  const records = createRefreshing({
    label: 'smart wallets track record',
    ttlMs: settings.ttlSeconds * MS_PER_SECOND,
    now,
    build: () => fetchTrackRecord(settings, timeoutMs, fetchImpl),
  })
  return { get: () => records.fresh() }
}
