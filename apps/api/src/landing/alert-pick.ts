import type { AfterHoursItem } from '@angler-pocket/shared'

import type { Config } from '../core/config'

/** A story the page shows, with the move it is shown with and what that move is measured from. */
export type PickedStory = { item: AfterHoursItem; movePct: number; since: 'close' | 'news' }

type AlertRules = Pick<Config['landing'], 'alertMinMovePct' | 'alertSkipPatterns'>

/** The move since the last close when it reaches the floor, else the move since the news; null when neither does. */
function shownMove(item: AfterHoursItem, minMovePct: number): Pick<PickedStory, 'movePct' | 'since'> | null {
  const close = item.moveSinceLastClosePct
  if (close !== null && Math.abs(close) >= minMovePct) return { movePct: close, since: 'close' }
  const news = item.moveSincePublishPct
  if (news !== null && Math.abs(news) >= minMovePct) return { movePct: news, since: 'news' }
  return null
}

/**
 * The stories worth a card: a headline that reports (not one of the skip patterns: forecasts, listicles) with a real move
 * of the token on Solana. The most important first as Angler rates them, then the largest move, then the newest; one
 * story per ticker.
 */
export function pickStories(items: readonly AfterHoursItem[], rules: AlertRules): PickedStory[] {
  const picked = items.flatMap((item) => {
    if (rules.alertSkipPatterns.some((pattern) => pattern.test(item.title))) return []
    const move = shownMove(item, rules.alertMinMovePct)
    return move === null ? [] : [{ item, ...move }]
  })
  picked.sort(
    (a, b) =>
      (b.item.importance ?? -1) - (a.item.importance ?? -1) ||
      Math.abs(b.movePct) - Math.abs(a.movePct) ||
      Date.parse(b.item.publishedAt) - Date.parse(a.item.publishedAt),
  )
  const tickers = new Set<string>()
  return picked.filter((story) => {
    if (tickers.has(story.item.ticker)) return false
    tickers.add(story.item.ticker)
    return true
  })
}
