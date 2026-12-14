import { smartWalletsSchema, type SmartWallets } from '@angler-pocket/shared'

import type { Config } from '../config'
import { createRefreshing } from '../refreshing'
import { fetchJson, type Fetch } from '../upstream'

const SERVICE = 'movers'
const TRACK_RECORD_PATH = '/api/wallets/track-record'
const MS_PER_SECOND = 1000

export type TrackRecord = { get(): Promise<SmartWallets> }

/** The one read of the Movers API; the answer is checked with the shared schema here and nowhere else. */
export function fetchTrackRecord(
  { moversBaseUrl }: Pick<Config['smartWallets'], 'moversBaseUrl'>,
  timeoutMs: number,
  fetchImpl: Fetch = fetch,
): Promise<SmartWallets> {
  return fetchJson({
    fetchImpl,
    service: SERVICE,
    url: new URL(TRACK_RECORD_PATH, moversBaseUrl),
    schema: smartWalletsSchema,
    timeoutMs,
  })
}

/**
 * The track records, kept for `ttlSeconds`. When Movers fails, the last good copy is served. Only a start with Movers
 * down has nothing to serve and fails the request.
 */
export function createTrackRecord(
  settings: Pick<Config['smartWallets'], 'moversBaseUrl' | 'ttlSeconds'>,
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
