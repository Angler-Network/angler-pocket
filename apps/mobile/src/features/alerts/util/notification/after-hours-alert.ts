import type { AfterHoursItem, MarketState } from '@angler-pocket/shared'

import { z } from 'zod'

import { type AlertRules, passesRule } from '../alert-rules'
import { TEST_ALERT_LABEL } from './alert-notification'
import { formatChange } from '../../../../lib/format/change'
import { formatUtcClock, formatUtcMoment } from '../../../../lib/market/utc-clock'
import {
  type ExchangeClock,
  formatTimeOnExchange,
  weekdayAt,
  withTimeOnPhone,
} from '../../../../lib/market/exchange-time'
import { isSinceClose } from '../../../../lib/market/since-close'

// It only selects an item of the feed: the mint and everything else come from the feed, not from the notification.
const storyIdSchema = z.string().min(1)

type AfterHoursWatch = {
  /** Tickers the user follows. */
  followed: ReadonlySet<string>
  /** Mints of the tokens the wallet holds. */
  heldMints: ReadonlySet<string>
  /** What the user asked of the alerts of a stock; a stock with no rule alerts as it always did. */
  rules?: AlertRules
  /**
   * When the user turned alerts on. A story of a stock with a rule stays eligible after `since` (its move may cross the
   * threshold in a later poll), but never from before this.
   */
  notBefore?: Date
}

/**
 * The news that came out while the exchange was closed and after its last close, and after `since`, about a stock the user follows or whose token the
 * wallet holds, and that has not alerted yet. Newest first.
 */
export function matchAfterHoursAlerts(
  items: readonly AfterHoursItem[],
  watch: AfterHoursWatch,
  alerted: ReadonlySet<string>,
  since: Date,
): AfterHoursItem[] {
  return items
    .filter(
      (item) =>
        item.closedAtPublish &&
        isSinceClose(item) &&
        Date.parse(item.publishedAt) > eligibleFrom(watch, item.ticker, since).getTime() &&
        !alerted.has(item.id) &&
        (watch.followed.has(item.ticker) || watch.heldMints.has(item.token.mint)) &&
        passesRule(item, watch.rules?.[item.ticker]),
    )
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
}

function eligibleFrom(watch: AfterHoursWatch, ticker: string, since: Date): Date {
  return watch.rules?.[ticker] === undefined ? since : (watch.notBefore ?? since)
}

type AfterHoursNotificationContent = {
  title: string
  body: string
  /** The sub-text line of the notification: the state of the market, and "Test alert" for a test. */
  subtitle: string
  data: { storyId: string; mint: string }
}

type NotificationOptions = {
  /** What the alert calls the exchange, for example "Wall Street". */
  marketName: string
  /** Days and times are on this clock, as in the app: the Friday close is "Fri" on a phone where it is already Saturday. */
  exchangeClock: ExchangeClock
  nowMs: number
  /** The alert of the Settings test button: it is the same alert, with "Test alert" in the sub-text. */
  isTest?: boolean
  /** The time zone of the phone, for the local time in brackets; undefined is the zone of the device. */
  localZone?: string
  /** Why the alert fired under the rule of the user: "Moved +3.10%, your threshold 2%". Null or absent: no rule. */
  reason?: string | null
}

/**
 * For example the title "NVDA -3.07% since Fri close", the body with the headline, and the sub-text "Wall Street closed ·
 * opens Mon 9:30 AM ET (5:30 PM GMT+3)" (or "Market open"). The body ends with the attribution of the price and the time
 * of the check that read it, where a collapsed notification does not cut it. The number is the move since the last close of the exchange, as
 * on the card and the widget; a story with no such move says what the move is since.
 */
export function toAfterHoursNotification(
  item: AfterHoursItem,
  { exchangeClock, isTest = false, localZone, marketName, nowMs, reason = null }: NotificationOptions,
): AfterHoursNotificationContent {
  const { market } = item
  return {
    title: notificationTitle(item, exchangeClock),
    // Published is the time of the article; seen is the check that found it. A local notification shows at once, so the check is also the delivery.
    body: [
      item.title,
      `Published ${formatUtcMoment(item.publishedAt)} · seen ${formatUtcClock(nowMs)} · Price data by CoinGecko`,
      reason,
    ]
      .filter(Boolean)
      .join('\n'),
    subtitle: [isTest ? TEST_ALERT_LABEL : null, marketLine(market, marketName, nowMs, exchangeClock, localZone)]
      .filter(Boolean)
      .join(' · '),
    data: { storyId: item.id, mint: item.token.mint },
  }
}

function notificationTitle(item: AfterHoursItem, exchangeClock: ExchangeClock): string {
  if (item.moveSinceLastClosePct !== null) {
    return `${item.ticker} ${formatChange(item.moveSinceLastClosePct)} since ${weekdayAt(item.market.lastCloseAt, exchangeClock.timeZone)} close`
  }
  if (item.moveSincePublishPct !== null) {
    return `${item.ticker} ${formatChange(item.moveSincePublishPct)} since the article`
  }
  return `${item.ticker} news`
}

/** The state of the market at `nowMs`: a market that was closed when the feed was made and has since passed its open is open. */
function marketLine(
  market: MarketState,
  marketName: string,
  nowMs: number,
  exchangeClock: ExchangeClock,
  localZone?: string,
): string {
  if (market.isOpen || nowMs >= Date.parse(market.nextOpenAt)) return 'Market open'
  const opens = formatTimeOnExchange(market.nextOpenAt, exchangeClock)
  return `${marketName} closed · opens ${withTimeOnPhone(opens, market.nextOpenAt, exchangeClock, localZone)}`
}

/** The first of the stories that came out since the close, else the first of all: news the exchange has not traded on yet. */
function newestNews(stories: readonly AfterHoursItem[]): AfterHoursItem | undefined {
  return stories.find(isSinceClose) ?? stories[0]
}

/**
 * The story the test alert shows: a story of the first stock the user follows that has one, else of a stock the wallet
 * holds, else the story with the biggest move since the close. In each case a story that came out since the close comes
 * before an older one, so the alert names news that the move can be a reaction to. Undefined when the feed is empty.
 */
export function pickTestStory(
  items: readonly AfterHoursItem[],
  followed: readonly string[],
  heldMints: ReadonlySet<string>,
): AfterHoursItem | undefined {
  for (const ticker of followed) {
    const story = newestNews(items.filter((item) => item.ticker === ticker))
    if (story !== undefined) return story
  }
  const held = newestNews(items.filter((item) => heldMints.has(item.token.mint)))
  if (held !== undefined) return held
  const sinceClose = items.filter(isSinceClose)
  const size = (item: AfterHoursItem) => Math.abs(item.moveSinceLastClosePct ?? item.moveSincePublishPct ?? 0)
  return (sinceClose.length > 0 ? sinceClose : items).reduce<AfterHoursItem | undefined>(
    (top, item) => (top === undefined || size(item) > size(top) ? item : top),
    undefined,
  )
}

/** The story a tapped notification carries, or null when the data is not an After Hours alert. */
export function storyIdFromNotificationData(data: Record<string, unknown>): string | null {
  const storyId = storyIdSchema.safeParse(data.storyId)
  return storyId.success ? storyId.data : null
}
