import type { AfterHoursItem } from '@angler-pocket/shared'

import { formatSinceCloseBeforeArticle } from './market-label'

/**
 * The move since the close that came before the article, for the story screen: only when that close is not the last one,
 * because then it is the headline move and a third line would say the same twice.
 */
export function moveBeforeArticle(
  item: Pick<AfterHoursItem, 'closeBeforePublishAt' | 'market' | 'moveSinceClosePct'>,
  timeZone?: string,
): { label: string; percent: number | null } | undefined {
  if (Date.parse(item.closeBeforePublishAt) === Date.parse(item.market.lastCloseAt)) return undefined
  return {
    label: formatSinceCloseBeforeArticle(item.closeBeforePublishAt, timeZone),
    percent: item.moveSinceClosePct,
  }
}
