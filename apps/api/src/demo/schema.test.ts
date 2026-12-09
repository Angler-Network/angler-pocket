import { describe, expect, it } from 'vitest'

import { snapshotRowSchema } from './schema'

const recorded = {
  mint: 'mint',
  symbol: 'NVDAx',
  name: 'NVIDIA xStock',
  logoUrl: null,
  priceUsd: 129,
  rawPriceUsd: 130,
  multiplier: 1.0028,
  multiplierSource: 'token-2022 scaledUiAmountConfig',
  change24hPct: 0.1,
  reserveUsd: 3_800_000,
  topPoolAddress: 'pool',
}

describe('snapshotRowSchema', () => {
  it('keeps the reserve of the top pool that a recording holds', () => {
    expect(snapshotRowSchema.parse({ ...recorded, topPoolReserveUsd: 2_300_000 }).topPoolReserveUsd).toBe(2_300_000)
  })

  // A recording made before the top pool reserve was read holds the token total only.
  it('falls back to the token total for an older recording, and to nothing for a token without a pool', () => {
    expect(snapshotRowSchema.parse(recorded).topPoolReserveUsd).toBe(3_800_000)
    expect(snapshotRowSchema.parse({ ...recorded, topPoolAddress: null }).topPoolReserveUsd).toBeNull()
  })
})
