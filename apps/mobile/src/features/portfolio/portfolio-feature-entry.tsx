import { useMobileWallet } from '@wallet-ui/react-native-kit'

import { Card } from '@/components/card'
import { CoingeckoAttribution } from '@/components/coingecko-attribution'
import { EmptyState } from '@/components/empty-state'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { WalletFeatureConnectCard } from '@/features/wallet/wallet-feature-connect-card'

export function PortfolioFeatureEntry() {
  const { account, connect } = useMobileWallet()

  return (
    <ShellUiPage>
      {account ? (
        <Card>
          <EmptyState
            description="Your token holdings and what they are worth will show here."
            icon="pie-chart-outline"
            title="Portfolio is coming"
          />
        </Card>
      ) : (
        <WalletFeatureConnectCard connect={connect} />
      )}
      <CoingeckoAttribution />
    </ShellUiPage>
  )
}
