import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { Button } from 'heroui-native/button'
import { useState } from 'react'
import { RefreshControl } from 'react-native'

import { CoingeckoAttribution } from '@/components/coingecko-attribution'
import { SectionHeader } from '@/components/section-header'
import { config } from '@/config'
import { usePortfolio } from '@/features/portfolio/data-access/use-portfolio'
import { PortfolioUiContent } from '@/features/portfolio/ui/portfolio-ui-content'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { WalletFeatureConnectCard } from '@/features/wallet/wallet-feature-connect-card'

export function PortfolioFeatureEntry() {
  const { account, connect } = useMobileWallet()
  const [sampleActive, setSampleActive] = useState(false)

  // A real wallet replaces the sample for good: disconnecting must not bring the sample back.
  if (account && sampleActive) setSampleActive(false)

  const isSample = !account && sampleActive
  const wallet = account?.address ?? (isSample ? (config.sampleWallet ?? null) : null)
  const portfolio = usePortfolio(wallet)

  const sampleButton = config.sampleWallet ? (
    <Button onPress={() => setSampleActive(true)} size="lg" variant="outline">
      Try a sample wallet
    </Button>
  ) : null

  return (
    <ShellUiPage
      refreshControl={
        wallet ? (
          <RefreshControl onRefresh={() => void portfolio.refetch()} refreshing={portfolio.isRefetching} />
        ) : undefined
      }
    >
      {wallet === null ? (
        <WalletFeatureConnectCard connect={connect} secondaryAction={sampleButton} />
      ) : (
        <>
          {isSample ? (
            <SectionHeader
              actionLabel="Exit"
              onActionPress={() => setSampleActive(false)}
              title="Sample wallet, not yours"
            />
          ) : null}
          <PortfolioUiContent
            error={portfolio.error?.error ?? null}
            onRetry={() => void portfolio.refetch()}
            portfolio={portfolio.data}
          />
        </>
      )}
      <CoingeckoAttribution />
    </ShellUiPage>
  )
}
