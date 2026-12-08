import type { AfterHoursFeed, Health, Portfolio } from '@angler-pocket/shared'

import type { ApiResult } from '../../api/data-access/api-client'
import { composeSnapshot, type WidgetSnapshot } from '../util/widget-model'

export type WidgetRefreshDeps = {
  now: () => Date
  load: () => Promise<WidgetSnapshot | null>
  save: (snapshot: WidgetSnapshot) => Promise<void>
  getPortfolio: (wallet: string) => Promise<ApiResult<Portfolio>>
  getAfterHours: () => Promise<ApiResult<AfterHoursFeed>>
  getHealth: () => Promise<ApiResult<Health>>
  loadFollowed: () => Promise<readonly string[]>
  afterHoursRows: number
}

const dataOf = <T>(result: PromiseSettledResult<ApiResult<T>>): T | undefined =>
  result.status === 'fulfilled' && result.value.ok ? result.value.data : undefined

/**
 * The refresh of the widgets on their own interval, with no screen open: ask the API again for the wallet the app saved
 * and save the new snapshot. What fails to load stays as it was saved. Null when the app has not saved a wallet yet.
 */
export async function refreshWidgetSnapshot(deps: WidgetRefreshDeps): Promise<WidgetSnapshot | null> {
  const saved = await deps.load()
  if (saved === null) return null

  const [portfolio, feed, health, followed] = await Promise.allSettled([
    deps.getPortfolio(saved.wallet),
    deps.getAfterHours(),
    deps.getHealth(),
    deps.loadFollowed(),
  ])
  const next = composeSnapshot(saved, {
    wallet: saved.wallet,
    now: deps.now(),
    portfolio: dataOf(portfolio),
    feed: dataOf(feed),
    followed: followed.status === 'fulfilled' ? followed.value : [],
    demo: dataOf(health)?.demo,
    afterHoursRows: deps.afterHoursRows,
  })
  await deps.save(next)
  return next
}
