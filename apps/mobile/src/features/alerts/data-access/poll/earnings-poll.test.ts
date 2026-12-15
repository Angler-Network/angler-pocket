import type { AfterHoursItem, EarningsEvent, EarningsEvents } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import type { ApiResult } from '@/platform/api/api-client'
import type { EarningsRecords } from '../../util/notification/earnings-night'
import type { AlertsState } from '../stores/alerts-state'
import { type EarningsPollDeps, expireEarningsNights, runEarningsPoll } from './earnings-poll'

const MINT = 'So11111111111111111111111111111111111111112'
const PREFIX = 'earnings-'

vi.mock('../../../../config', () => ({
  alerts: { earningsIdPrefix: 'earnings-', earningsRecordedAfterMs: 60 * 60 * 1000 },
}))

const NOW = new Date('2026-12-08T22:00:00.000Z')
const RELEASED = '2026-12-08T21:20:00.000Z'
const ENDS = '2026-12-09T14:30:00.000Z'
const WALLET = '11111111111111111111111111111111'
const enabled: AlertsState = { enabled: true, wallet: null, enabledAt: null, lastCheckedAt: null, alertedIds: [] }

const event = (ticker: string, overrides: Partial<EarningsEvent> = {}): EarningsEvent =>
  ({
    ticker,
    releasedAt: RELEASED,
    endsAt: ENDS,
    token: { mint: MINT, priceUsd: 1 },
    moveSinceReleasePct: 1,
    ...overrides,
  }) as EarningsEvent
const story = (id: string, ticker: string, publishedAt: string): AfterHoursItem =>
  ({ id, ticker, publishedAt, title: id, token: { mint: MINT } }) as AfterHoursItem
const record = (overrides: Partial<EarningsRecords[string]> = {}): EarningsRecords[string] => ({
  releasedAt: RELEASED,
  endsAt: ENDS,
  mint: MINT,
  dismissed: false,
  ...overrides,
})
const found = (events: EarningsEvent[], unavailable: string[] = [], asOf = NOW): ApiResult<EarningsEvents> => ({
  ok: true,
  data: { events, unavailable, asOf: asOf.toISOString() },
})

type Options = {
  state?: AlertsState
  followed?: string[]
  events?: ApiResult<EarningsEvents>
  records?: EarningsRecords
  /** The identifiers in the shade; defaults to the ticker of every record. */
  shown?: string[]
  stories?: AfterHoursItem[] | null
  held?: string[]
  now?: Date
  failPresent?: string[]
}

function setup(options: Options) {
  let records = options.records ?? {}
  const presented: [string, string | null][] = []
  const dismissed: string[] = []
  const fetchEvents = vi.fn<EarningsPollDeps['fetchEvents']>(() => Promise.resolve(options.events ?? found([])))
  const deps: EarningsPollDeps = {
    now: () => options.now ?? NOW,
    load: () => Promise.resolve(options.state ?? enabled),
    loadRecords: () => Promise.resolve(records),
    saveRecords: (next) => {
      records = next
      return Promise.resolve()
    },
    fetchFeed: () =>
      Promise.resolve(
        options.stories === null
          ? { ok: false, error: { kind: 'network' } }
          : { ok: true, data: { asOf: NOW.toISOString(), items: options.stories ?? [], unreliable: [] } },
      ),
    loadFollowed: () => Promise.resolve(options.followed ?? ['NVDA']),
    loadHeldMints: () => Promise.resolve(new Set(options.held ?? [])),
    fetchEvents,
    shownIds: () => Promise.resolve(options.shown ?? Object.keys(records).map((ticker) => `${PREFIX}${ticker}`)),
    present: (item, news) => {
      if (options.failPresent?.includes(item.ticker)) return Promise.reject(new Error('notification failed'))
      presented.push([item.ticker, news?.id ?? null])
      return Promise.resolve()
    },
    dismiss: (ids) => {
      dismissed.push(...ids)
      return Promise.resolve()
    },
  }
  return { deps, presented, dismissed, fetchEvents, records: () => records }
}

describe('runEarningsPoll', () => {
  it('shows the night with the latest news of the ticker, and does nothing while alerts are off', async () => {
    const stories = [story('old', 'NVDA', '2026-12-08T10:00:00.000Z'), story('new', 'NVDA', '2026-12-08T21:30:00.000Z')]
    const on = setup({ events: found([event('NVDA')]), stories })
    expect(await runEarningsPoll(on.deps)).toBe('done')
    expect(on.presented).toEqual([['NVDA', 'new']])

    const off = setup({ state: { ...enabled, enabled: false }, events: found([event('NVDA')]) })
    expect(await runEarningsPoll(off.deps)).toBe('skipped')
    expect(off.presented).toEqual([])
  })

  // An outage must not clear a night that is going on; the end of the event and the clock of the phone do.
  it.each([
    ['the event is over (the backend lists none)', { events: found([]) }, 'done', true],
    ['the SEC could not be read', { events: found([], ['NVDA']) }, 'done', false],
    ['the request fails', { events: { ok: false, error: { kind: 'network' } } as const }, 'failed', false],
    ['the feed cannot be read', { stories: null }, 'failed', false],
    [
      'the end time has passed, though the backend still lists it',
      {
        events: found([event('NVDA')], [], new Date('2026-12-09T14:29:00.000Z')),
        now: new Date('2026-12-09T14:31:00.000Z'),
      },
      'done',
      true,
    ],
    [
      'the end time has passed and the request fails',
      { events: { ok: false, error: { kind: 'network' } } as const, now: new Date(ENDS) },
      'failed',
      true,
    ],
  ] satisfies [string, Options, string, boolean][])(
    'a shown night when %s',
    async (_name, options, outcome, removed) => {
      const run = setup({ records: { NVDA: record() }, ...options })
      expect(await runEarningsPoll(run.deps)).toBe(outcome)
      expect(run.dismissed).toEqual(removed ? [`${PREFIX}NVDA`] : [])
      expect(Object.keys(run.records())).toEqual(removed ? [] : ['NVDA'])
      expect(run.presented).toEqual([])
    },
  )

  it('replays a recorded night from now, with the time it had left, so that the demo shows it and then ends it', async () => {
    const recordedAt = new Date('2026-12-01T22:06:00.000Z')
    const recorded = event('NVDA', { releasedAt: '2026-12-01T21:06:00.000Z', endsAt: '2026-12-02T14:30:00.000Z' })
    const run = setup({ events: found([recorded], [], recordedAt) })
    await runEarningsPoll(run.deps)
    expect(run.presented).toEqual([['NVDA', null]])
    // 16 h 24 min were left at the recording; they are left from now.
    expect(run.records().NVDA?.endsAt).toBe('2026-12-09T14:24:00.000Z')

    const later = setup({
      records: run.records(),
      events: found([recorded], [], recordedAt),
      now: new Date('2026-12-09T14:25:00.000Z'),
    })
    await runEarningsPoll(later.deps)
    expect(later.dismissed).toEqual([`${PREFIX}NVDA`])
  })

  it('respects a swipe: the night stays away until its release changes, and a new release shows again', async () => {
    const swiped = setup({ records: { NVDA: record() }, shown: [], events: found([event('NVDA')]) })
    await runEarningsPoll(swiped.deps)
    expect(swiped.presented).toEqual([])
    expect(swiped.records().NVDA?.dismissed).toBe(true)

    const later = setup({ records: swiped.records(), shown: [], events: found([event('NVDA')]) })
    await runEarningsPoll(later.deps)
    expect(later.presented).toEqual([])

    const newRelease = event('NVDA', { releasedAt: '2026-12-08T21:50:00.000Z' })
    const again = setup({ records: swiped.records(), shown: [], events: found([newRelease]) })
    await runEarningsPoll(again.deps)
    expect(again.presented).toEqual([['NVDA', null]])
  })

  it('keeps watching a running night of a held token after its news has left the feed, and stops when it is sold', async () => {
    const held = setup({
      state: { ...enabled, wallet: WALLET },
      followed: [],
      held: [MINT],
      records: { AMD: record() },
      events: found([event('AMD')]),
    })
    await runEarningsPoll(held.deps)
    expect(held.fetchEvents).toHaveBeenCalledWith(['AMD'])
    expect(held.dismissed).toEqual([])

    const sold = setup({ state: { ...enabled, wallet: WALLET }, followed: [], held: [], records: { AMD: record() } })
    await runEarningsPoll(sold.deps)
    expect(sold.fetchEvents).not.toHaveBeenCalled()
    expect(sold.dismissed).toEqual([`${PREFIX}AMD`])
  })

  it('removes the nights that ended and shows the others even when one notification fails', async () => {
    const run = setup({
      followed: ['NVDA', 'AMD'],
      records: { INTC: record({ mint: 'gone' }) },
      shown: [`${PREFIX}INTC`],
      events: found([event('NVDA'), event('AMD')]),
      failPresent: ['NVDA'],
    })
    expect(await runEarningsPoll(run.deps)).toBe('failed')
    expect(run.dismissed).toEqual([`${PREFIX}INTC`])
    expect(run.presented).toEqual([['AMD', null]])
    // The one that failed is not remembered as shown, so that the next poll does not read it as a swipe.
    expect(Object.keys(run.records())).toEqual(['AMD'])
  })

  it('asks for nothing and clears the nights when no stock is followed or held', async () => {
    const none = setup({ followed: [], records: { NVDA: record() } })
    expect(await runEarningsPoll(none.deps)).toBe('done')
    expect(none.fetchEvents).not.toHaveBeenCalled()
    expect(none.dismissed).toEqual([`${PREFIX}NVDA`])
  })
})

describe('expireEarningsNights', () => {
  it('ends the nights that are over by the clock with no request, and keeps the others', async () => {
    const run = setup({ records: { NVDA: record({ endsAt: '2026-12-08T21:59:00.000Z' }), AMD: record() } })
    const running = await expireEarningsNights(run.deps)
    expect(run.dismissed).toEqual([`${PREFIX}NVDA`])
    expect(Object.keys(running)).toEqual(['AMD'])
    expect(run.fetchEvents).not.toHaveBeenCalled()
  })
})
