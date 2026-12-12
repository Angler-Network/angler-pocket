import type { ReactElement } from 'react'
import type { WidgetTaskHandlerProps } from 'react-native-android-widget'

import { widget } from '@/config'
import { readFollowedTickers } from '@/features/after-hours/data-access/following-store'
import { apiClient } from '@/features/api/data-access/api'
import { loadWidgetSnapshot, saveWidgetSnapshot } from '@/features/widget/data-access/widget-snapshot-store'
import { refreshWidgetSnapshot } from '@/features/widget/data-access/widget-refresh'
import { AfterHoursWidget } from '@/features/widget/ui/after-hours-widget'
import { PortfolioWidget } from '@/features/widget/ui/portfolio-widget'
import type { WidgetSnapshot } from '@/features/widget/util/widget-model'

export const widgetViews: Record<string, (snapshot: WidgetSnapshot | null, heightDp: number) => ReactElement> = {
  [widget.portfolioName]: (snapshot, heightDp) => <PortfolioWidget heightDp={heightDp} snapshot={snapshot} />,
  [widget.afterHoursName]: (snapshot, heightDp) => (
    <AfterHoursWidget heightDp={heightDp} nowMs={Date.now()} snapshot={snapshot} />
  ),
}

let refreshing: Promise<WidgetSnapshot | null> | null = null

async function refreshOrLoad(): Promise<WidgetSnapshot | null> {
  try {
    return await refreshWidgetSnapshot({
      now: () => new Date(),
      load: loadWidgetSnapshot,
      save: saveWidgetSnapshot,
      getPortfolio: (wallet) => apiClient.getPortfolio(wallet),
      getAfterHours: () => apiClient.getAfterHours(),
      getBoard: () => apiClient.getBoard(),
      getHealth: () => apiClient.getHealth(),
      getNextOpen: (ticker) => apiClient.getNextOpen(ticker),
      loadFollowed: readFollowedTickers,
      afterHoursRows: widget.afterHoursRows,
      portfolioRows: widget.portfolioRows,
    })
  } catch {
    return loadWidgetSnapshot()
  }
}

/**
 * On its own interval, and when it is added, a widget asks the API again; what fails keeps the saved snapshot. Android
 * wakes both widgets together, so they share one refresh: one set of requests and one save, not two that race.
 */
function currentSnapshot(): Promise<WidgetSnapshot | null> {
  refreshing ??= refreshOrLoad().finally(() => {
    refreshing = null
  })
  return refreshing
}

/** Registered in index.js: Android runs it with no screen when a widget is added, resized or due for its update. */
export async function widgetTaskHandler(props: WidgetTaskHandlerProps): Promise<void> {
  const view = widgetViews[props.widgetInfo.widgetName]
  if (view === undefined) return

  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
      props.renderWidget(view(await currentSnapshot(), props.widgetInfo.height))
      break
    case 'WIDGET_RESIZED':
      props.renderWidget(view(await loadWidgetSnapshot(), props.widgetInfo.height))
      break
    default:
      break
  }
}
