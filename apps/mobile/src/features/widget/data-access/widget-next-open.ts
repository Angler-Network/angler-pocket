import type { NextOpen } from '@angler-pocket/shared'

import type { ApiResult } from '../../api/data-access/api-client'
import type { WidgetSnapshot } from '../util/widget-model'

/**
 * The snapshot with the estimate of the next open on each After Hours row, from the API. A row of an open exchange, a stock
 * with no estimate and a read that fails have none: the widget then shows the row as before.
 */
export async function withNextOpen(
  snapshot: WidgetSnapshot,
  getNextOpen: (ticker: string) => Promise<ApiResult<NextOpen>>,
): Promise<WidgetSnapshot> {
  const afterHours = await Promise.all(
    snapshot.afterHours.map(async (row) => {
      if (row.market.isOpen) return { ...row, nextOpenGapPct: null }
      const answer = await getNextOpen(row.ticker).catch(() => null)
      const gap = answer?.ok === true ? (answer.data.estimate?.gapPct ?? null) : null
      return { ...row, nextOpenGapPct: gap }
    }),
  )
  return { ...snapshot, afterHours }
}
