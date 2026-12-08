import type { AfterHoursItem, EarningsEvent, EarningsEvents } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import type { ApiResult } from '@/features/api/data-access/api-client'
import type { AlertsState } from './alerts-state'
import { type EarningsPollDeps, runEarningsPoll } from './earnings-poll'

const MINT = 'So11111111111111111111111111111111111111112'
const PREFIX = 'earnings-'
const enabled: AlertsState = { enabled: true, wallet: null, enabledAt: null, lastCheckedAt: null, alertedIds: [] }

const event = (ticker: string): EarningsEvent =>
  ({ ticker, token: { mint: MINT, priceUsd: 1 }, moveSinceReleasePct: 1 }) as EarningsEvent
const story = (id: string, ticker: string, publishedAt: string): AfterHoursItem =>
  ({ id, ticker, publishedAt, title: id, token: { mint: MINT } }) as AfterHoursItem

function setup(options: {
  state?: AlertsState
  followed?: string[]
  events?: ApiResult<EarningsEvents>
  shown?: string[]
  stories?: AfterHoursItem[]
}) {
  const presented: [string, string | null][] = []
  const dismissed: string[][] = []
  const fetchEvents = vi.fn<EarningsPollDeps['fetchEvents']>(() =>
    Promise.resolve(
      options.events ?? { ok: true, data: { events: [], unavailable: [], asOf: '2026-12-08T22:00:00.000Z' } },
    ),
  )
  const deps: EarningsPollDeps = {
    load: () => Promise.resolve(options.state ?? enabled),
    fetchFeed: () =>
      Promise.resolve({ ok: true, data: { asOf: '2026-12-08T22:00:00.000Z', items: options.stories ?? [] } }),
    loadFollowed: () => Promise.resolve(options.followed ?? ['NVDA']),
    loadHeldMints: () => Promise.resolve(new Set<string>()),
    fetchEvents,
    shownIds: () => Promise.resolve(options.shown ?? []),
    present: (item, news) => {
      presented.push([item.ticker, news?.id ?? null])
      return Promise.resolve()
    },
    dismiss: (ids) => {
      dismissed.push([...ids])
      return Promise.resolve()
    },
    maxTickers: 50,
    idPrefix: PREFIX,
  }
  return { deps, presented, dismissed, fetchEvents }
}

const found = (events: EarningsEvent[], unavailable: string[] = []): ApiResult<EarningsEvents> => ({
  ok: true,
  data: { events, unavailable, asOf: '2026-12-08T22:00:00.000Z' },
})

describe('runEarningsPoll', () => {
  it('shows the earnings night with the latest news of the ticker, and does nothing while alerts are off', async () => {
    const stories = [story('old', 'NVDA', '2026-12-08T10:00:00.000Z'), story('new', 'NVDA', '2026-12-08T21:30:00.000Z')]
    const on = setup({ events: found([event('NVDA')]), stories })
    expect(await runEarningsPoll(on.deps)).toBe('done')
    expect(on.presented).toEqual([['NVDA', 'new']])

    const off = setup({ state: { ...enabled, enabled: false }, events: found([event('NVDA')]) })
    expect(await runEarningsPoll(off.deps)).toBe('skipped')
    expect(off.presented).toEqual([])
  })

  it('removes the notification when the event is over, and keeps it when the filings could not be read', async () => {
    const shown = [`${PREFIX}NVDA`]
    const over = setup({ shown, events: found([]) })
    await runEarningsPoll(over.deps)
    expect(over.dismissed).toEqual([[`${PREFIX}NVDA`]])

    const outage = setup({ shown, events: found([], ['NVDA']) })
    await runEarningsPoll(outage.deps)
    expect(outage.dismissed).toEqual([])
  })

  it('keeps everything as it is when the request fails', async () => {
    const failed = setup({ shown: [`${PREFIX}NVDA`], events: { ok: false, error: { kind: 'network' } } })
    expect(await runEarningsPoll(failed.deps)).toBe('failed')
    expect(failed.dismissed).toEqual([])
    expect(failed.presented).toEqual([])
  })

  it('asks for nothing and clears the notifications when no stock is followed or held', async () => {
    const none = setup({ followed: [], shown: [`${PREFIX}NVDA`] })
    expect(await runEarningsPoll(none.deps)).toBe('done')
    expect(none.fetchEvents).not.toHaveBeenCalled()
    expect(none.dismissed).toEqual([[`${PREFIX}NVDA`]])
  })
})
