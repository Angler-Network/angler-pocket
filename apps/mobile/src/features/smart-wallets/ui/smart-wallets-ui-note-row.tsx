import type { SmartWalletNote } from '@angler-pocket/shared'
import { Pressable, View } from 'react-native'

import { ChangeText } from '@/components/ui/data/change-text'
import { Text } from '@/components/ui/text'
import { formatUsdCompact } from '@/lib/format/format'
import { formatUtcMoment } from '@/lib/market/utc-clock'

type SmartWalletsUiNoteRowProps = {
  note: SmartWalletNote
  /** Opens the token screen of the note by its mint. */
  onOpen: (mint: string) => void
}

/** One note: the token, the day the news came out in UTC, what the wallet bought net before it, and the price an hour after. */
export function SmartWalletsUiNoteRow({ note, onOpen }: SmartWalletsUiNoteRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      className="min-h-17 flex-row items-center gap-3 border-b border-app-hairline px-4 py-3 active:bg-app-chip"
      onPress={() => onOpen(note.mint)}
      testID="wallet-note-row"
    >
      <View className="min-w-0 flex-1">
        <Text className="text-row" numberOfLines={1} weight="semibold">
          {note.symbol}
        </Text>
        <Text className="text-caption text-app-muted">{formatUtcMoment(note.publishedAt)}</Text>
      </View>
      <View className="items-end">
        <Text className="text-label" weight="medium">{`${formatUsdCompact(note.netUsd)} bought`}</Text>
        <View className="flex-row items-center gap-1">
          <ChangeText className="text-label" percent={note.priceAfterPct} />
          <Text className="text-caption text-app-muted">1h after</Text>
        </View>
      </View>
    </Pressable>
  )
}
