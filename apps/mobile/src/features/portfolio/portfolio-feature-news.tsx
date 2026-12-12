import type { Holding } from '@angler-pocket/shared'
import { useRouter } from 'expo-router'
import { useMemo } from 'react'
import { View } from 'react-native'

import { JUST_CLOSED_MS, NEWS_CLOCK_MS } from '@/config'
import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import { useFollowing } from '@/features/after-hours/data-access/use-following'
import { marketPhase } from '@/features/markets/util/market-phase'
import { useHeldNews } from '@/features/news/data-access/use-held-news'
import { NewsUiContent } from '@/features/news/ui/news-ui-content'
import { PortfolioUiFollowedNews } from '@/features/portfolio/ui/portfolio-ui-followed-news'
import { SectionHeader } from '@/components/section-header'
import { useNow } from '@/features/shell/data-access/use-now'

function HeldNews({ wallet }: { wallet: string }) {
  const news = useHeldNews(wallet)
  const now = useNow(NEWS_CLOCK_MS)
  return (
    <NewsUiContent
      chips={news.chips}
      error={news.error}
      holdings={news.holdings}
      items={news.items}
      now={now}
      onRetry={news.refresh}
      onSelect={news.select}
      selectedMint={news.selectedMint}
      symbols={news.symbols}
    />
  )
}

function FollowedNews() {
  const router = useRouter()
  const feed = useAfterHours()
  const { followed } = useFollowing()
  const now = useNow(NEWS_CLOCK_MS)
  const items = useMemo(
    () =>
      (feed.data?.items ?? [])
        .filter((item) => followed.includes(item.ticker))
        .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)),
    [feed.data, followed],
  )
  const market = items[0]?.market
  return (
    <PortfolioUiFollowedNews
      followedCount={followed.length}
      items={items}
      now={now}
      onOpen={(id) => router.push({ pathname: '/after-hours/[id]', params: { id } })}
      phase={market === undefined ? 'closed' : marketPhase(market, now, JUST_CLOSED_MS)}
    />
  )
}

type PortfolioFeatureNewsProps = {
  wallet: string
  holdings: readonly Holding[]
}

/** The news under the holdings: about the tokens of the wallet, and for a wallet with none about the followed stocks. */
export function PortfolioFeatureNews({ holdings, wallet }: PortfolioFeatureNewsProps) {
  const held = holdings.length > 0
  return (
    <View className="gap-2">
      <SectionHeader title={held ? 'News about your tokens' : 'News about stocks you follow'} />
      {held ? <HeldNews wallet={wallet} /> : <FollowedNews />}
    </View>
  )
}
