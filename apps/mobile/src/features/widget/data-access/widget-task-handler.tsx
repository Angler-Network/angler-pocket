import type { ReactElement } from 'react'
import type { WidgetTaskHandlerProps } from 'react-native-android-widget'

import { widget } from '@/config'
import { loadFollowedTickers } from '@/features/after-hours/data-access/following-store'
import { apiClient } from '@/features/api/data-access/api'
import { loadWidgetSnapshot, saveWidgetSnapshot } from '@/features/widget/data-access/widget-snapshot-store'
import { refreshWidgetSnapshot } from '@/features/widget/data-access/widget-refresh'
import { AfterHoursWidget } from '@/features/widget/ui/after-hours-widget'
import { PortfolioWidget } from '@/features/widget/ui/portfolio-widget'
import type { WidgetSnapshot } from '@/features/widget/util/widget-model'

export const widgetViews: Record<string, (snapshot: WidgetSnapshot | null) => ReactElement> = {
  [widget.portfolioName]: (snapshot) => <PortfolioWidget snapshot={snapshot} />,
  [widget.afterHoursName]: (snapshot) => <AfterHoursWidget snapshot={snapshot} />,
}

/** On its own interval, and when it is added, a widget asks the API again; what fails keeps the saved snapshot. */
async function currentSnapshot(): Promise<WidgetSnapshot | null> {
  try {
    const refreshed = await refreshWidgetSnapshot({
      now: () => new Date(),
      load: loadWidgetSnapshot,
      save: saveWidgetSnapshot,
      getPortfolio: (wallet) => apiClient.getPortfolio(wallet),
      getAfterHours: () => apiClient.getAfterHours(),
      getHealth: () => apiClient.getHealth(),
      loadFollowed: loadFollowedTickers,
      afterHoursRows: widget.afterHoursRows,
    })
    return refreshed ?? (await loadWidgetSnapshot())
  } catch {
    return loadWidgetSnapshot()
  }
}

/** Registered in index.js: Android runs it with no screen when a widget is added, resized or due for its update. */
export async function widgetTaskHandler(props: WidgetTaskHandlerProps): Promise<void> {
  const view = widgetViews[props.widgetInfo.widgetName]
  if (view === undefined) return

  switch (props.widgetAction) {
    case 'WIDGET_ADDED':
    case 'WIDGET_UPDATE':
      props.renderWidget(view(await currentSnapshot()))
      break
    case 'WIDGET_RESIZED':
      props.renderWidget(view(await loadWidgetSnapshot()))
      break
    default:
      break
  }
}
