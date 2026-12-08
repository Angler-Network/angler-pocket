import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { View } from 'react-native'

import { CoingeckoAttribution } from '@/components/coingecko-attribution'
import { SectionHeader } from '@/components/section-header'
import { Text } from '@/components/text'
import { app } from '@/config'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { ShellUiThemeSwitcher } from '@/features/shell/ui/shell-ui-theme-switcher'
import { WalletFeatureAccount } from '@/features/wallet/wallet-feature-account'
import { WalletFeatureConnectCard } from '@/features/wallet/wallet-feature-connect-card'
import { WalletFeatureSignIn } from '@/features/wallet/wallet-feature-sign-in'
import packageJson from '../../../package.json'

export function SettingsFeatureEntry() {
  const { account, connect, disconnect, signIn } = useMobileWallet()

  return (
    <ShellUiPage>
      <SectionHeader title="Wallet" />
      {account ? (
        <>
          <WalletFeatureAccount account={account} disconnect={disconnect} />
          <WalletFeatureSignIn account={account} signIn={signIn} />
        </>
      ) : (
        <WalletFeatureConnectCard connect={connect} />
      )}
      <SectionHeader title="Appearance" />
      <ShellUiThemeSwitcher />
      <View className="items-center gap-1 pt-2">
        <CoingeckoAttribution />
        <Text className="text-xs text-app-faint">{`${app.name} v${packageJson.version}`}</Text>
      </View>
    </ShellUiPage>
  )
}
