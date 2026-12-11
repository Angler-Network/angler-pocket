import { useRouter } from 'expo-router'
import { RefreshControl } from 'react-native'

import { CoingeckoAttribution } from '@/components/coingecko-attribution'
import { PortfolioFeatureSeekerHeader } from '@/features/portfolio/portfolio-feature-seeker-header'
import { usePortfolio } from '@/features/portfolio/data-access/use-portfolio'
import { PortfolioUiContent } from '@/features/portfolio/ui/portfolio-ui-content'
import { PortfolioUiNewsLink } from '@/features/portfolio/ui/portfolio-ui-news-link'
import { useRefreshOnFocus } from '@/features/shell/data-access/use-refresh-on-focus'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { WalletFeatureGate } from '@/features/wallet/wallet-feature-gate'

const REFRESH_KEYS = [['portfolio']] as const

export function PortfolioFeatureEntry() {
  const router = useRouter()
  const { address } = useActiveWallet()
  const portfolio = usePortfolio(address)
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
          error={portfolio.error?.error ?? null}
          onRetry={() => void portfolio.refetch()}
          portfolio={portfolio.data}
        />
        {address ? <PortfolioUiNewsLink onPress={() => router.push('/news')} /> : null}
      </WalletFeatureGate>
    </ShellUiPage>
  )
}
