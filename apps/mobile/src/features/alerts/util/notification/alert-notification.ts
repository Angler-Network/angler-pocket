import { type Alert, solanaAddressSchema } from '@angler-pocket/shared'

import { formatChange } from '../../../../lib/format/change'

type NotificationContent = {
  title: string
  body: string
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

/** One notification for the news items that came beyond the per-poll cap. */
export function toSummaryContent(count: number): { title: string; body: string } {
  return {
    title: 'News about your tokens',
    body: `${count} more ${count === 1 ? 'item' : 'items'}. Open the app to read ${count === 1 ? 'it' : 'them'}.`,
  }
}

/** The mint a tapped notification carries, or null when the data is not ours. */
export function mintFromNotificationData(data: Record<string, unknown>): string | null {
  const mint = solanaAddressSchema.safeParse(data.mint)
  return mint.success ? mint.data : null
}
