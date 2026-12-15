import { smartWalletsSchema } from '@angler-pocket/shared'

import { readFixture } from './recorded-reads'
import { fixturesDir, manifestSchema } from './schema'
import type { ActivityService } from '../smart-wallets/activity'
import type { TrackRecord } from '../smart-wallets/movers-track-record'

export const SMART_WALLETS_FIXTURE = 'smart-wallets.json'

/** The track records that the recorder wrote. */
export function createDemoTrackRecord(dir: string = fixturesDir): TrackRecord {
  const recorded = readFixture(dir, SMART_WALLETS_FIXTURE, smartWalletsSchema)
  return { get: () => Promise.resolve(recorded) }
}

/** The demo makes no chain read: no buys, at the time of the recording, like every other route of the demo. */
export function createDemoActivity(dir: string = fixturesDir): ActivityService & { now(): Date } {
  const { recordedAt } = readFixture(dir, 'manifest.json', manifestSchema)
  const asOf = new Date(recordedAt)
  return {
    now: () => asOf,
    activity: () => Promise.resolve({ buys: [], unavailable: [], asOf: recordedAt }),
  }
}
