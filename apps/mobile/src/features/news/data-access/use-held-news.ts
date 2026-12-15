import { useMemo, useState } from 'react'

import { NEWS_FILTER_CHIPS } from '@/config'
import { useNews } from '@/features/news/data-access/use-news'
import { chipTokens, heldMints, sortNewestFirst, symbolsByMint } from '@/features/news/util/news-shaping'
import { usePortfolio } from '@/features/portfolio/data-access/use-portfolio'
import { isNotFound } from '@/features/after-hours/data-access/chart/token-query-retry'
import { useTokenNews } from '@/features/token/data-access/use-token-news'

/**
 * News for the tokens of one wallet: the merged feed, or the feed of one chosen token. The portfolio query is shared
 * with the Portfolio tab, so it is fetched once. A chosen token is fetched on its own, so its news shows however old
 * it is next to the news of the other tokens.
 */
export function useHeldNews(wallet: string | null) {
  const portfolio = usePortfolio(wallet)
  const holdings = portfolio.data?.holdings
  const mints = useMemo(() => heldMints(holdings ?? []), [holdings])
  const symbols = useMemo(() => symbolsByMint(holdings ?? []), [holdings])
  const chips = useMemo(() => chipTokens(holdings ?? [], NEWS_FILTER_CHIPS), [holdings])

  const [chosenMint, choose] = useState<string | null>(null)
  const selectedMint = chips.some((chip) => chip.mint === chosenMint) ? chosenMint : null

  const allNews = useNews(mints)
  const tokenNews = useTokenNews(selectedMint)
  const feed = selectedMint === null ? allNews : tokenNews

  // The backend does not know every token a wallet holds; for the news of such a token that means no news.
  const unknownToken = selectedMint !== null && isNotFound(feed.error)
  const items = useMemo(() => {
    if (feed.data) return sortNewestFirst(feed.data.items)
    return unknownToken ? [] : undefined
  }, [feed.data, unknownToken])
  const error = unknownToken ? null : ((feed.error ?? portfolio.error)?.error ?? null)

  function refresh() {
    void portfolio.refetch()
    if (selectedMint !== null) void tokenNews.refetch()
    else if (mints.length > 0) void allNews.refetch()
  }

  return {
    holdings,
    chips,
    symbols,
    selectedMint,
    select: choose,
    items,
    error,
    isRefreshing: portfolio.isRefetching || feed.isRefetching,
    refresh,
  }
}
