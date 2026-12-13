import { useRouter } from 'expo-router'
import { useMemo } from 'react'
import { RefreshControl, View } from 'react-native'

import { CoingeckoAttribution } from '@/components/coingecko-attribution'
import { PortfolioFeatureNews } from '@/features/portfolio/portfolio-feature-news'
import { PortfolioFeatureSeekerHeader } from '@/features/portfolio/portfolio-feature-seeker-header'
import { usePortfolio } from '@/features/portfolio/data-access/use-portfolio'
import { useStockMoves } from '@/features/portfolio/data-access/use-stock-moves'
import { PortfolioUiContent } from '@/features/portfolio/ui/portfolio-ui-content'
import { splitHoldings } from '@/features/portfolio/util/split-holdings'
import { SeekerFeatureCard } from '@/features/seeker/seeker-feature-card'
import { useRefreshOnFocus } from '@/features/shell/data-access/use-refresh-on-focus'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { WalletFeatureGate } from '@/features/wallet/wallet-feature-gate'

const REFRESH_KEYS = [['portfolio'], ['news'], ['token-news']] as const

export function PortfolioFeatureEntry() {
  const router = useRouter()
  const { address, canTrySample, isSample, trySample } = useActiveWallet()
  const portfolio = usePortfolio(address)
  const stockMoves = useStockMoves()
  const holdings = portfolio.data?.holdings
  const split = useMemo(() => splitHoldings(holdings ?? [], stockMoves.moves), [holdings, stockMoves.moves])
  useRefreshOnFocus(REFRESH_KEYS)

  return (
    <ShellUiPage
      refreshControl={
        address ? (
          <RefreshControl onRefresh={() => void portfolio.refetch()} refreshing={portfolio.isRefetching} />
        ) : undefined
      }
    >
      <CoingeckoAttribution className="items-start px-1 py-0" />
      <WalletFeatureGate>
        {address ? <PortfolioFeatureSeekerHeader address={address} /> : null}
        <PortfolioUiContent
          crypto={split.crypto}
          error={portfolio.error?.error ?? null}
          onBrowseStocks={() => router.navigate('/')}
          onRetry={() => void portfolio.refetch()}
          onSeeSample={canTrySample && !isSample ? trySample : null}
          portfolio={portfolio.data}
          seekerCard={address ? <SeekerFeatureCard address={address} variant="compact" /> : null}
          stocks={split.stocks}
          stocksFailure={stockMoves.failure === null ? null : { error: stockMoves.failure, onRetry: stockMoves.retry }}
        />
        {address && holdings !== undefined ? (
          <View className="mt-5">
            <PortfolioFeatureNews holdings={holdings} wallet={address} />
          </View>
        ) : null}
      </WalletFeatureGate>
    </ShellUiPage>
  )
}
