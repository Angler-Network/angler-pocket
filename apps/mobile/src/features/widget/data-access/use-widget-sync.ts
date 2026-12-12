import { requestWidgetUpdate } from 'react-native-android-widget'
import { useEffect, useRef } from 'react'

import { widget } from '@/config'
import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import { useFollowing } from '@/features/after-hours/data-access/use-following'
import { apiClient } from '@/features/api/data-access/api'
import { useApiHealth } from '@/features/api/data-access/use-api-health'
import { useBoard } from '@/features/markets/data-access/use-board'
import { usePortfolio } from '@/features/portfolio/data-access/use-portfolio'
import { withNextOpen } from '@/features/widget/data-access/widget-next-open'
import { widgetViews } from '@/features/widget/data-access/widget-task-handler'
import { loadWidgetSnapshot, saveWidgetSnapshot } from '@/features/widget/data-access/widget-snapshot-store'
import { composeSnapshot } from '@/features/widget/util/widget-model'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'

const WIDGET_NAMES = [widget.portfolioName, widget.afterHoursName] as const

/**
 * Saves what the app has loaded for the wallet, so the widgets show it, and asks the widgets on the home screen to draw
 * it. The widgets do the same on their own interval; this makes them current whenever the app loads fresh data.
 */
export function useWidgetSync(): void {
  const { address, isSample } = useActiveWallet()
  const portfolio = usePortfolio(address).data
  const feed = useAfterHours().data
  const board = useBoard().data
  const { followed, loaded } = useFollowing()
  const demo = useApiHealth().data?.demo
  const sawWallet = useRef(false)

  useEffect(() => {
    // The wallet kit loads the saved account after the first render, so "no wallet" is a disconnect only after one was seen;
    // then the widgets drop its portfolio and go on with the followed stocks.
    if (address !== null) sawWallet.current = true
    const disconnected = address === null && sawWallet.current
    // Without a saved list of followed stocks the After Hours rows would be empty for a moment and then jump.
    if (!loaded || (portfolio === undefined && feed === undefined && board === undefined && !disconnected)) return
    void (async () => {
      const composed = composeSnapshot(await loadWidgetSnapshot(), {
        wallet: address,
        sample: isSample,
        now: new Date(),
        portfolio,
        feed,
        board,
        followed,
        demo,
        afterHoursRows: widget.afterHoursRows,
        portfolioRows: widget.portfolioRows,
      })
      const next = await withNextOpen(composed, (ticker) => apiClient.getNextOpen(ticker))
      await saveWidgetSnapshot(next)
      for (const widgetName of WIDGET_NAMES) {
        const view = widgetViews[widgetName]
        if (view) await requestWidgetUpdate({ widgetName, renderWidget: (info) => view(next, info.height) })
      }
    })().catch(() => undefined)
  }, [address, board, demo, feed, followed, isSample, loaded, portfolio])
}
