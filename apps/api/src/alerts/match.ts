import type { Alert, NewsItem } from '@angler-pocket/shared'

export type HeldToken = { mint: string; symbol: string }

/**
 * The news items that deserve a notification: published after `since`, with a price reaction of a token that the
 * wallet holds. The reaction names the token by mint, so two tokens with one symbol are told apart; an item without a
 * reaction has no known token and no price move to show, so it is left out. Each news id appears once, newest first.
 */
export function matchAlerts(items: readonly NewsItem[], held: readonly HeldToken[], since: Date): Alert[] {
  const heldByMint = new Map(held.map((token) => [token.mint, token]))
  const seen = new Set<string>()
  const alerts: Alert[] = []

  for (const item of items) {
    const token = item.reaction === null ? undefined : heldByMint.get(item.reaction.mint)
    if (item.reaction === null || token === undefined) continue
    if (Date.parse(item.publishedAt) <= since.getTime() || seen.has(item.id)) continue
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
