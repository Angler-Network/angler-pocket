import { useRouter } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { Card } from '@/components/ui/data/card'
import { StateFrame } from '@/components/ui/feedback/state-frame'
import { NEWS_CLOCK_MS } from '@/config'
import { ApiUiPending } from '@/components/api/api-ui-pending'
import { useNow } from '@/platform/shell/use-now'

import { useSmartWallets } from '../../features/smart-wallets/data-access/use-smart-wallets'
import { useWalletFollowFlow } from '../../features/smart-wallets/data-access/use-wallet-follow-flow'
import { SmartWalletsFeatureFollowSheet } from './smart-wallets-feature-follow-sheet'
import { SmartWalletsUiLimits } from '../../features/smart-wallets/ui/smart-wallets-ui-limits'
import { SmartWalletsUiList } from '../../features/smart-wallets/ui/smart-wallets-ui-list'
import { SmartWalletsUiMakerSwitch } from '../../features/smart-wallets/ui/smart-wallets-ui-maker-switch'
import { SmartWalletsUiSignInSheet } from '../../features/smart-wallets/ui/smart-wallets-ui-sign-in-sheet'
import { FOLLOW_FULL_TEXT } from '../../features/smart-wallets/util/wallet-copy'
import { hiddenCount, visibleWallets } from '../../features/smart-wallets/util/wallet-list'

/** The Wallets tab of Markets: wallets that bought before news about a token came out, and how often the price followed. */
export function SmartWalletsFeatureEntry() {
  const router = useRouter()
  const { error, refetch, wallets } = useSmartWallets()
  const flow = useWalletFollowFlow()
  const [showMarketMakers, setShowMarketMakers] = useState(false)
  const now = useNow(NEWS_CLOCK_MS)
  const followed = new Set(flow.followed.map((entry) => entry.wallet))
  const justFollowed = wallets?.find((wallet) => wallet.wallet === flow.followedNow)

  if (wallets === undefined) {
    return (
      <View className="px-4 pt-2">
        <ApiUiPending error={error} label="Loading wallets" onRetry={refetch} subject="Wallets" />
      </View>
    )
  }

  const listed = visibleWallets(wallets, showMarketMakers)
  const hidden = hiddenCount(wallets)
  return (
    <View className="pt-3" testID="wallets-tab">
      <SmartWalletsUiLimits />
      {hidden === 0 && !showMarketMakers ? null : (
        <SmartWalletsUiMakerSwitch hidden={hidden} onChange={setShowMarketMakers} shown={showMarketMakers} />
      )}
      {flow.full ? (
        <Text className="px-4 pb-3 text-label text-app-danger" testID="wallet-follow-full">
          {FOLLOW_FULL_TEXT}
        </Text>
      ) : null}
      {listed.length === 0 ? (
        <View className="px-4">
          <Card>
            <StateFrame
              framed={false}
              description={
                wallets.length === 0
                  ? 'Wallets show up here once they bought a token before news about it came out. Check again later.'
                  : 'Every wallet on the list is a likely market maker or bot. Turn the switch on to see them.'
              }
              icon="wallet-outline"
              title="No wallets yet"
            />
          </Card>
        </View>
      ) : (
        <SmartWalletsUiList
          followed={followed}
          now={now}
          onOpen={(wallet) => router.push({ pathname: '/smart-wallet/[wallet]', params: { wallet } })}
          onToggleFollow={flow.toggle}
          wallets={listed}
        />
      )}
      {flow.signIn === null ? null : (
        <SmartWalletsUiSignInSheet connect={flow.signIn.connect} note={flow.signIn.note} onClose={flow.signIn.close} />
      )}
      {justFollowed === undefined ? null : (
        <SmartWalletsFeatureFollowSheet onClose={flow.closeFollowed} wallet={justFollowed} />
      )}
    </View>
  )
}
