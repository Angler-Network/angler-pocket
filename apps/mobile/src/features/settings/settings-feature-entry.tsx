import Constants from 'expo-constants'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { Linking, View } from 'react-native'

import { CoingeckoAttribution } from '@/components/coingecko-attribution'
import { SectionHeader } from '@/components/section-header'
import { Text } from '@/components/text'
import { app } from '@/config'
import { useFollowing } from '@/features/after-hours/data-access/use-following'
import { useRefreshAlertsStateOnFocus } from '@/features/alerts/data-access/use-alerts-state'
import { useAlertsSetting } from '@/features/alerts/data-access/use-alerts-setting'
import { followingStatus } from '@/features/alerts/util/following-status'
import { AlertsUiSettings } from '@/features/alerts/ui/alerts-ui-settings'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { SeekerFeatureCard } from '@/features/seeker/seeker-feature-card'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'
import { ShellUiThemeSwitcher } from '@/features/shell/ui/shell-ui-theme-switcher'
import { useConnectWallet } from '@/features/wallet/data-access/use-connect-wallet'
import { WalletFeatureAccount } from '@/features/wallet/wallet-feature-account'
import { WalletFeatureConnectCard } from '@/features/wallet/wallet-feature-connect-card'
import { WalletFeatureSignIn } from '@/features/wallet/wallet-feature-sign-in'

export function SettingsFeatureEntry() {
  const { account, signIn } = useMobileWallet()
  const connect = useConnectWallet()
  const { connectedAddress: address } = useActiveWallet()
  const alerts = useAlertsSetting(address)
  const { followed } = useFollowing()
  useRefreshAlertsStateOnFocus()

  return (
    <ShellUiPage>
      <SectionHeader title="Wallet" />
      {account ? (
        <>
          <WalletFeatureAccount account={account} />
          <WalletFeatureSignIn account={account} signIn={signIn} />
        </>
      ) : (
        <WalletFeatureConnectCard connect={connect} />
      )}
      {address ? <SeekerFeatureCard address={address} variant="full" /> : null}
      <SectionHeader title="Alerts" />
      <AlertsUiSettings
        busy={alerts.busy || !alerts.loaded}
        enabled={alerts.enabled}
        notice={alerts.notice}
        onOpenSettings={() => void Linking.openSettings()}
        onSendTest={() => void alerts.sendTest()}
        onToggle={(enabled) => void alerts.setEnabled(enabled)}
        status={followingStatus(followed.length, alerts.enabled, alerts.lastCheckedAt)}
      />
      <SectionHeader title="Appearance" />
      <ShellUiThemeSwitcher />
      <View className="items-center gap-1 pt-2">
        <CoingeckoAttribution />
        <Text className="text-caption text-app-faint">{`${app.name} v${Constants.expoConfig?.version ?? ''}`}</Text>
      </View>
    </ShellUiPage>
  )
}
