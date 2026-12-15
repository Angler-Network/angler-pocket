import Constants from 'expo-constants'
import { useMobileWallet } from '@wallet-ui/react-native-kit'
import { Linking, View } from 'react-native'

import { CoingeckoAttribution } from '@/components/brand/coingecko-attribution'
import { app, links } from '@/config'
import { useFollowing } from '@/features/after-hours/data-access/use-following'
import { useRefreshAlertsStateOnFocus } from '@/features/alerts/data-access/use-alerts-state'
import { useAlertsSetting } from '@/features/alerts/data-access/use-alerts-setting'
import { followingStatus } from '@/features/alerts/util/following-status'
import { AlertsUiSettings } from '@/features/alerts/ui/alerts-ui-settings'
import { useFollowedWallets } from '@/features/smart-wallets/data-access/use-followed-wallets'
import { walletsStatus } from '@/features/smart-wallets/util/wallet-copy'
import { SettingsUiAbout } from '@/features/settings/settings-ui-about'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'
import { SeekerFeatureCard } from '@/features/seeker/seeker-feature-card'
import { ShellUiPage } from '@/components/shell/shell-ui-page'
import { ShellUiThemeSwitcher } from '@/components/shell/shell-ui-theme-switcher'
import { useConnectWallet } from '@/features/wallet/data-access/use-connect-wallet'
import { WalletFeatureAccount } from '@/features/wallet/wallet-feature-account'
import { WalletFeatureConnectCard } from '@/features/wallet/wallet-feature-connect-card'
import { WalletFeatureSignIn } from '@/features/wallet/wallet-feature-sign-in'

// The address without its scheme: React Native's URL does not read the host of an address.
const hostOf = (url: string) => url.replace(/^https?:\/\//, '').replace(/\/$/, '')

/** What the About card links: the address shown is the host, the page opens in the browser of the app. */
const ABOUT_LINKS = [
  { label: 'Website', value: hostOf(links.website), url: links.website },
  { label: 'Source code', value: 'GitHub', url: links.github },
] as const

export function SettingsFeatureEntry() {
  const { account, signIn } = useMobileWallet()
  const connect = useConnectWallet()
  const { connectedAddress: address } = useActiveWallet()
  const alerts = useAlertsSetting(address)
  const { followed } = useFollowing()
  const followedWallets = useFollowedWallets().followed
  useRefreshAlertsStateOnFocus()

  return (
    <ShellUiPage>
      {account ? (
        <>
          <WalletFeatureAccount account={account} />
          <WalletFeatureSignIn account={account} signIn={signIn} />
        </>
      ) : (
        <WalletFeatureConnectCard connect={connect} />
      )}
      {address ? <SeekerFeatureCard address={address} variant="full" /> : null}
      <AlertsUiSettings
        busy={alerts.busy || !alerts.loaded}
        enabled={alerts.enabled}
        notice={alerts.notice}
        onOpenSettings={() => void Linking.openSettings()}
        onSendTest={() => void alerts.sendTest()}
        onToggle={(enabled) => void alerts.setEnabled(enabled)}
        status={followingStatus(followed.length, alerts.enabled, alerts.lastCheckedAt)}
        walletsStatus={walletsStatus(followedWallets.length)}
      />
      <ShellUiThemeSwitcher />
      <SettingsUiAbout links={ABOUT_LINKS} version={`${app.name} ${Constants.expoConfig?.version ?? ''}`.trim()} />
      <View className="items-center pt-2">
        <CoingeckoAttribution />
      </View>
    </ShellUiPage>
  )
}
