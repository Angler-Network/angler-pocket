import { type Alert, solanaAddressSchema } from '@angler-pocket/shared'

import { formatChange } from '../../../../lib/format/change'

export type NotificationContent = {
  title: string
  body: string
  /** The mint: a tap opens the token screen. */
  data: { mint: string }
}

/** For example the title "SOL +3.20% since the news" and the headline as the body, like an After Hours alert. */
export function toNotificationContent(alert: Alert): NotificationContent {
  return {
    title: `${alert.symbol} ${formatChange(alert.changePct)} since the news`,
    body: alert.title,
    data: { mint: alert.mint },
  }
}

/** The sub-text of a test alert, so that nobody takes it for news. The title stays the one of a real alert. */
export const TEST_ALERT_LABEL = 'Test alert'

export function toNotificationSubtitle(isTest: boolean): { subtitle: string } | Record<string, never> {
  return isTest ? { subtitle: TEST_ALERT_LABEL } : {}
}

/** One notification for the items that came beyond the per-poll cap; `action` ends in the verb: "Open the app to read". */
export function toCountedSummary(title: string, action: string, count: number): { title: string; body: string } {
  const one = count === 1
  return { title, body: `${count} more ${one ? 'item' : 'items'}. ${action} ${one ? 'it' : 'them'}.` }
}

/** One notification for the news items that came beyond the per-poll cap. */
export function toSummaryContent(count: number): { title: string; body: string } {
  return toCountedSummary('News about your tokens', 'Open the app to read', count)
}

/** The mint a tapped notification carries, or null when the data is not ours. */
export function mintFromNotificationData(data: Record<string, unknown>): string | null {
  const mint = solanaAddressSchema.safeParse(data.mint)
  return mint.success ? mint.data : null
}
