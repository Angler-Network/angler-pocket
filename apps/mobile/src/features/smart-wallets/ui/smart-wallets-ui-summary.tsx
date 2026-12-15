import type { SmartWallet } from '@angler-pocket/shared'
import { View } from 'react-native'

import { AddressText } from '@/components/ui/data/address-text'
import { Text } from '@/components/ui/text'
import { Badge } from '@/components/ui/chips/badge'
import { Card } from '@/components/ui/data/card'
import { formatTimeAgo } from '@/lib/format/time-ago'
import { formatUtcMoment } from '@/lib/market/utc-clock'

import { boughtLine, followedLine } from '../util/wallet-list'
import { MARKET_MAKER_LABEL } from './smart-wallets-ui-row'

type SmartWalletsUiSummaryProps = {
  wallet: SmartWallet
  now: number
}

/** The head of a wallet's screen: its address, the counts and the time of its last note. */
export function SmartWalletsUiSummary({ now, wallet }: SmartWalletsUiSummaryProps) {
  return (
    <Card className="gap-1 p-4" testID="wallet-summary">
      <AddressText address={wallet.wallet} className="text-title text-app-ink" />
      {wallet.likelyMarketMaker ? <Badge label={MARKET_MAKER_LABEL} tone="warn" /> : null}
      <View className="gap-0.5 pt-2">
        <Text weight="medium">{boughtLine(wallet.n)}</Text>
        <Text className="text-app-muted" weight="medium">
          {followedLine(wallet)}
        </Text>
        {wallet.lastNoteAt === null ? null : (
          <Text className="text-label text-app-muted">
            {`Last note ${formatTimeAgo(wallet.lastNoteAt, now)} · ${formatUtcMoment(wallet.lastNoteAt)}`}
          </Text>
        )}
      </View>
    </Card>
  )
}
