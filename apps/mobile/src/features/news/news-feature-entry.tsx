import { RefreshControl } from 'react-native'

import { CoingeckoAttribution } from '@/components/coingecko-attribution'
import { NEWS_CLOCK_MS } from '@/config'
import { useHeldNews } from '@/features/news/data-access/use-held-news'
import { NewsUiContent } from '@/features/news/ui/news-ui-content'
import { useRefreshOnFocus } from '@/features/shell/data-access/use-refresh-on-focus'
import { useNow } from '@/features/shell/data-access/use-now'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { WalletFeatureGate } from '@/features/wallet/wallet-feature-gate'

// Portfolio feeds the mints, news and token-news feed the list.
const REFRESH_KEYS = [['portfolio'], ['news'], ['token-news']] as const

export function NewsFeatureEntry() {
  const { address } = useActiveWallet()
  const news = useHeldNews(address)
  const now = useNow(NEWS_CLOCK_MS)
  useRefreshOnFocus(REFRESH_KEYS)

  return (
    <ShellUiPage
      refreshControl={address ? <RefreshControl onRefresh={news.refresh} refreshing={news.isRefreshing} /> : undefined}
    >
      <WalletFeatureGate>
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
      </WalletFeatureGate>
      <CoingeckoAttribution />
    </ShellUiPage>
  )
}
