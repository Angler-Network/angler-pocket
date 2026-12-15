import type { AfterHoursFeed, Board, Health, NextOpen, Portfolio } from '@angler-pocket/shared'

import type { ApiResult } from '../../../platform/api/api-client'
import { composeSnapshot, type WidgetSnapshot } from '../util/widget-model'
import { withNextOpen } from './widget-next-open'

export type WidgetRefreshDeps = {
  now: () => Date
  load: () => Promise<WidgetSnapshot | null>
  save: (snapshot: WidgetSnapshot) => Promise<void>
  getPortfolio: (wallet: string) => Promise<ApiResult<Portfolio>>
  getAfterHours: () => Promise<ApiResult<AfterHoursFeed>>
  getBoard: () => Promise<ApiResult<Board>>
  getHealth: () => Promise<ApiResult<Health>>
  getNextOpen: (ticker: string) => Promise<ApiResult<NextOpen>>
  /** Rejects when storage cannot be read: the saved list stays then, and is not replaced by an empty one. */
  loadFollowed: () => Promise<readonly string[]>
  afterHoursRows: number
  portfolioRows: number
}

const dataOf = <T>(result: PromiseSettledResult<ApiResult<T>>): T | undefined =>
  result.status === 'fulfilled' && result.value.ok ? result.value.data : undefined

/**
 * The refresh of the widgets on their own interval, with no screen open: ask the API again for the wallet the app saved
 * (none: the followed stocks alone) and save the new snapshot. What fails to load stays as it was saved.
 */
export async function refreshWidgetSnapshot(deps: WidgetRefreshDeps): Promise<WidgetSnapshot> {
  const saved = await deps.load()
  const wallet = saved?.wallet ?? null

  const [portfolio, feed, board, health, followed] = await Promise.allSettled([
    wallet === null ? Promise.reject(new Error('no wallet')) : deps.getPortfolio(wallet),
    deps.getAfterHours(),
    deps.getBoard(),
    deps.getHealth(),
    deps.loadFollowed(),
  ])
  const next = composeSnapshot(saved, {
    wallet,
    sample: saved?.sample ?? false,
    now: deps.now(),
    portfolio: dataOf(portfolio),
    feed: dataOf(feed),
    board: dataOf(board),
    followed: followed.status === 'fulfilled' ? followed.value : undefined,
    demo: dataOf(health)?.demo,
    afterHoursRows: deps.afterHoursRows,
    portfolioRows: deps.portfolioRows,
  })
  const withEstimates = await withNextOpen(next, deps.getNextOpen)
  await deps.save(withEstimates)
  return withEstimates
}
