import type { SmartWallet } from '@angler-pocket/shared'
import { Pressable, View } from 'react-native'

import { AddressText } from '@/components/ui/data/address-text'
import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { Badge } from '@/components/ui/chips/badge'
import { formatTimeAgo } from '@/lib/format/time-ago'

import { boughtLine, followedLine } from '../util/wallet-list'

export const MARKET_MAKER_LABEL = 'Likely market maker or bot'

type SmartWalletsUiRowProps = {
  wallet: SmartWallet
  isFollowed: boolean
  /** Epoch ms for the age of the last note. */
  now: number
  onOpen: (wallet: string) => void
  onToggleFollow: (wallet: string) => void
}

/** A wallet of the list: its short address, how often it bought before news and how often the price followed, and a star. */
export function SmartWalletsUiRow({ isFollowed, now, onOpen, onToggleFollow, wallet }: SmartWalletsUiRowProps) {
  const lastNote = wallet.lastNoteAt === null ? 'No note yet' : `Last note ${formatTimeAgo(wallet.lastNoteAt, now)}`

  return (
    <View className="min-h-17 flex-row items-stretch border-b border-app-hairline">
      <Pressable
        accessibilityLabel={`Wallet ${wallet.wallet}. ${boughtLine(wallet.n)}. ${followedLine(wallet)}. ${lastNote}`}
        accessibilityRole="button"
        className="min-w-0 flex-1 gap-0.5 py-3 pl-4 active:bg-app-chip"
        onPress={() => onOpen(wallet.wallet)}
        testID="wallet-row"
      >
        <View className="flex-row flex-wrap items-center gap-2">
          <AddressText address={wallet.wallet} className="text-row text-app-ink" />
          {wallet.likelyMarketMaker ? <Badge label={MARKET_MAKER_LABEL} tone="warn" /> : null}
        </View>
        <Text className="text-label" weight="medium">
          {boughtLine(wallet.n)}
        </Text>
        <Text className="text-label text-app-muted" weight="medium">
          {followedLine(wallet)}
        </Text>
        <Text className="text-caption text-app-muted">{lastNote}</Text>
      </Pressable>
      <Pressable
        accessibilityLabel={`${isFollowed ? 'Unfollow' : 'Follow'} wallet ${wallet.wallet}`}
        accessibilityRole="button"
        accessibilityState={{ selected: isFollowed }}
        className="size-12 items-center justify-center self-center"
        onPress={() => onToggleFollow(wallet.wallet)}
        testID={`follow-wallet-${wallet.wallet}`}
      >
        <Icon colorClassName="accent-app-ink" name={isFollowed ? 'star' : 'star-outline'} size={22} />
      </Pressable>
    </View>
  )
}
