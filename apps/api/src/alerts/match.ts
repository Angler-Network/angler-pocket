import type { AfterHoursItem, Alert, NewsItem } from '@angler-pocket/shared'

import { tickerKey } from '../ticker-map/rules'

export type HeldToken = { mint: string; symbol: string }
/** A held tokenized stock, with the ticker of its company. */
export type HeldStock = HeldToken & { ticker: string }

/**
 * The news items that deserve a notification: published after `since`, important enough, with a price reaction of a
 * token that the wallet holds. The reaction names the token by mint; an item without a reaction has no known token and
 * no price move to show, so it is left out. Each news id appears once, newest first.
 */
export function matchAlerts(
  items: readonly NewsItem[],
  held: readonly HeldToken[],
  since: Date,
  minImportance: number,
): Alert[] {
  const heldByMint = new Map(held.map((token) => [token.mint, token]))
  const seen = new Set<string>()
  const alerts: Alert[] = []

  for (const item of items) {
    const token = item.reaction === null ? undefined : heldByMint.get(item.reaction.mint)
    if (item.reaction === null || token === undefined) continue
    if (Date.parse(item.publishedAt) <= since.getTime() || item.importance < minImportance) continue
    if (seen.has(item.id)) continue
    seen.add(item.id)
    alerts.push({
      id: item.id,
      mint: token.mint,
      symbol: token.symbol,
      title: item.title,
      url: item.url,
      publishedAt: item.publishedAt,
      changePct: item.reaction.changePct,
    })
  }

  return alerts.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
}

/**
 * The news service attributes an item to a held token by symbol, so a worthless token named "SOL" next to real SOL
 * would take the real news. Of tokens that share a symbol, only the first stays; callers pass the most valuable first.
 */
export function dropSymbolCollisions(held: readonly HeldToken[]): HeldToken[] {
  const seen = new Set<string>()
  return held.filter((token) => {
    const key = token.symbol.toUpperCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

/**
 * The stories of the After Hours feed that deserve a notification for a held tokenized stock: about the ticker of the token,
 * published after `since`, with a price move since publication to show. The feed has already kept only the stories that name
 * the company, so an alert never carries one that the feed would drop. Each story id appears once, newest first.
 */
export function matchStoryAlerts(items: readonly AfterHoursItem[], held: readonly HeldStock[], since: Date): Alert[] {
  const seen = new Set<string>()
  const alerts: Alert[] = []
  for (const item of items) {
    const token = held.find((stock) => tickerKey(stock.ticker) === tickerKey(item.ticker))
    if (token === undefined || item.moveSincePublishPct === null || seen.has(item.id)) continue
    if (Date.parse(item.publishedAt) <= since.getTime()) continue
    seen.add(item.id)
    alerts.push({
      id: item.id,
      mint: token.mint,
      symbol: token.symbol,
      title: item.title,
      url: item.url,
      publishedAt: item.publishedAt,
      changePct: item.moveSincePublishPct,
    })
  }
  return alerts.sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
}
