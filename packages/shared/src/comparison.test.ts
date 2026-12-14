import { describe, expect, it } from 'vitest'

import { versionComparisonSchema } from './comparison'

const MINT = 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh'
const row = {
  mint: MINT,
  symbol: 'nvdax',
  issuerName: 'xStocks',
  poolAddress: 'ALTP6gug9wv5mFtx2tSU1YYZ1NrEc2chDdMPoJA8f8pu',
  startPriceUsd: 100,
  endPriceUsd: 101,
  movePct: 1,
}
const open = {
  status: 'open',
  ticker: 'NVDA',
  since: '2026-12-13T12:05:00.000Z',
  startAt: '2026-12-13T13:00:00.000Z',
  endAt: '2026-12-14T03:00:00.000Z',
  rows: [row, row],
  gapPp: 0.5,
}

describe('versionComparisonSchema', () => {
  it('holds exactly two rows when it is open, and a reason when it is closed', () => {
    expect(versionComparisonSchema.safeParse(open).success).toBe(true)
    expect(versionComparisonSchema.safeParse({ ...open, rows: [row] }).success).toBe(false)
    expect(versionComparisonSchema.safeParse({ ...open, rows: [row, row, row] }).success).toBe(false)
    expect(
      versionComparisonSchema.safeParse({ status: 'closed', ticker: 'NVDA', reason: 'candle_missing' }).success,
    ).toBe(true)
    expect(versionComparisonSchema.safeParse({ status: 'closed', ticker: 'NVDA', reason: 'guess' }).success).toBe(false)
  })

  it('has no price that is not above zero', () => {
    expect(versionComparisonSchema.safeParse({ ...open, rows: [{ ...row, startPriceUsd: 0 }, row] }).success).toBe(
      false,
    )
  })
})
