import type { SwapSide } from '@angler-pocket/shared'

import { storyIdFromNotificationData } from './after-hours-alert'
import { mintFromNotificationData } from './alert-notification'

/** The buttons of an After Hours alert. The identifiers are what the response of a tap carries. */
export const TRADE_ACTIONS = { buy: 'buy', sell: 'sell' } as const satisfies Record<SwapSide, string>

export type NotificationRoute =
  | { pathname: '/after-hours/[id]'; params: { id: string } }
  // `prepared` makes the swap screen set the amount and ask for the quote. The wallet opens only when the user taps.
  | { pathname: '/swap/[id]'; params: { id: string; side: SwapSide; prepared: '1' } }
  | { pathname: '/token/[mint]'; params: { mint: string } }

/**
 * Where a tap on an alert, or on one of its buttons, goes. `action` is the identifier of the button; any other value is a
 * tap on the notification itself. The buttons exist only on After Hours alerts, so a button on anything else goes nowhere.
 */
export function routeForNotification(action: string, data: Record<string, unknown>): NotificationRoute | null {
  const storyId = storyIdFromNotificationData(data)
  if (action === TRADE_ACTIONS.buy || action === TRADE_ACTIONS.sell) {
    const side: SwapSide = action === TRADE_ACTIONS.buy ? 'buy' : 'sell'
    return storyId === null ? null : { pathname: '/swap/[id]', params: { id: storyId, side, prepared: '1' } }
  }
  if (storyId !== null) return { pathname: '/after-hours/[id]', params: { id: storyId } }
  const mint = mintFromNotificationData(data)
  return mint === null ? null : { pathname: '/token/[mint]', params: { mint } }
}
