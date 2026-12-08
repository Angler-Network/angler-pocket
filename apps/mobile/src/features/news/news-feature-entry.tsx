import { RefreshControl } from 'react-native'

import { NEWS_CLOCK_MS } from '@/config'
import { CoingeckoAttribution } from '@/components/coingecko-attribution'
import { useHeldNews } from '@/features/news/data-access/use-held-news'
import { NewsUiContent } from '@/features/news/ui/news-ui-content'
import { useNow } from '@/features/shell/data-access/use-now'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { WalletFeatureGate } from '@/features/wallet/wallet-feature-gate'

export function NewsFeatureEntry() {
  const { address } = useActiveWallet()
  const { holdings, items, mints, news, portfolio } = useHeldNews(address)
  const now = useNow(NEWS_CLOCK_MS)

  function refresh() {
    void portfolio.refetch()
    if (mints.length > 0) void news.refetch()
  }

  return (
    <ShellUiPage
      refreshControl={
        address ? (
          <RefreshControl onRefresh={refresh} refreshing={portfolio.isRefetching || news.isRefetching} />
        ) : undefined
      }
    >
      <WalletFeatureGate>
        <NewsUiContent
          error={(news.error ?? portfolio.error)?.error ?? null}
          holdings={holdings}
          items={items}
          mints={mints}
          now={now}
          onRetry={refresh}
        />
      </WalletFeatureGate>
      <CoingeckoAttribution />
    </ShellUiPage>
  )
}
