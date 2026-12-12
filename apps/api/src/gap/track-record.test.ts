import { describe, expect, it, vi } from 'vitest'

import { formatLine, type EstimateRecord, type GradeRecord } from './log'
import { createTrackRecords } from './track-record'

const OPEN = Date.parse('2026-12-14T14:30:00Z')
const NOW = Date.parse('2026-12-14T15:30:00Z')
const estimate: EstimateRecord = {
  loggedAt: '2026-12-14T13:30:00.000Z',
  ticker: 'NVDA',
  openAt: new Date(OPEN).toISOString(),
  closeAt: '2026-12-11T21:00:00.000Z',
  priceAtLastCloseUsd: 100,
  priceNowUsd: 102,
  movePct: 2,
  hoursToOpen: 1,
  gapPct: 1.6,
  lowPct: 0.4,
  highPct: 3.2,
  n: 300,
  bucket: 'up to 2 h',
  modelVersion: 'v1',
}
const grade: GradeRecord = {
  gradedAt: '2026-12-14T15:00:00.000Z',
  ticker: 'NVDA',
  openAt: estimate.openAt,
  bellPriceUsd: 101,
}
const settings = {
  url: 'https://raw.example/owner/repo/gap-log',
  ttlSeconds: 60,
  lookbackDays: 90,
  opens: [Date.parse('2026-12-11T14:30:00Z'), OPEN],
  timeoutMs: 1000,
}

function branch(files: Record<string, string>) {
  return vi.fn((input: string) => {
    const path = input.replace(`${settings.url}/`, '')
    return Promise.resolve(path in files ? new Response(files[path]) : new Response('404: Not Found', { status: 404 }))
  })
}

describe('the track record from the gap-log branch', () => {
  it('reads the grades by date, then the estimates of the opens that have a grade, and caches the result', async () => {
    const fetchImpl = branch({
      'grades/2026-12-14.jsonl': formatLine(grade),
      'estimates/2026-12-14.jsonl': formatLine(estimate),
    })
    const records = createTrackRecords(settings, fetchImpl, () => NOW)
    expect(await records.ticker('NVDA')).toMatchObject({ n: 1, hitRate: 1 })
    expect((await records.all()).n).toBe(1)
    expect((await records.ticker('AMD')).n).toBe(0)
    // Two dates of grades, one of estimates, read once.
    expect(fetchImpl).toHaveBeenCalledTimes(3)
  })

  it('is empty with no url, and when the branch cannot be read, without failing', async () => {
    const none = createTrackRecords({ ...settings, url: undefined }, branch({}), () => NOW)
    expect((await none.all()).n).toBe(0)
    const down = vi.fn(() => Promise.resolve(new Response('', { status: 500 })))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect((await createTrackRecords(settings, down, () => NOW).all()).n).toBe(0)
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })
})
