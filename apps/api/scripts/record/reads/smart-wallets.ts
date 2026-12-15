import { renameSync, writeFileSync } from 'node:fs'

import type { Config } from '../../../src/core/config'
import { fixturesDir } from '../../../src/demo/schema'
import { SMART_WALLETS_FIXTURE } from '../../../src/demo/smart-wallets'
import { fetchTrackRecord } from '../../../src/smart-wallets/movers-track-record'
import type { Fetch } from '../../../src/core/upstream'

/** Reads the track records from the Movers API and writes them as the demo fixture. The old file stays when the read fails. */
export async function recordSmartWallets(config: Config, fetchImpl: Fetch): Promise<number> {
  const wallets = await fetchTrackRecord(config.smartWallets, config.upstreamTimeoutMs, fetchImpl)
  const target = `${fixturesDir}${SMART_WALLETS_FIXTURE}`
  writeFileSync(`${target}.tmp`, `${JSON.stringify(wallets, null, 2)}\n`)
  renameSync(`${target}.tmp`, target)
  return wallets.length
}
