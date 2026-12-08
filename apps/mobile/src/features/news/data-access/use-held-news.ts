import { useMemo } from 'react'

import { NEWS_MAX_MINTS } from '@/config'
import { usePortfolio } from '@/features/portfolio/data-access/use-portfolio'
import { useNews } from '@/features/news/data-access/use-news'
import { heldMints, sortNewestFirst } from '@/features/news/util/news-shaping'

/** News for the tokens of one wallet. The portfolio query is shared with the Portfolio tab, so it is fetched once. */
export function useHeldNews(wallet: string | null) {
  const portfolio = usePortfolio(wallet)
  const holdings = portfolio.data?.holdings
  const mints = useMemo(() => heldMints(holdings ?? [], NEWS_MAX_MINTS), [holdings])
  const news = useNews(mints)
  const items = useMemo(() => (news.data ? sortNewestFirst(news.data.items) : undefined), [news.data])

  return { holdings, mints, items, portfolio, news }
}
