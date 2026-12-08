import { openBrowserAsync } from 'expo-web-browser'
import { RefreshControl } from 'react-native'

import { CoingeckoAttribution } from '@/components/coingecko-attribution'
import { useHeldNews } from '@/features/news/data-access/use-held-news'
import { NewsUiContent } from '@/features/news/ui/news-ui-content'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { WalletFeatureGate } from '@/features/wallet/wallet-feature-gate'

export function NewsFeatureEntry() {
  const { address } = useActiveWallet()
  const { holdings, items, mints, news, portfolio } = useHeldNews(address)

  function refresh() {
    void portfolio.refetch()
    void news.refetch()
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
          now={new Date()}
          onOpen={(url) => void openBrowserAsync(url)}
          onRetry={refresh}
        />
      </WalletFeatureGate>
      <CoingeckoAttribution />
    </ShellUiPage>
  )
}
