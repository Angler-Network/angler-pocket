import { View } from 'react-native'

import { ChangeText } from '@/components/change-text'
import { Text } from '@/components/text'
import { UNPRICED } from '@/lib/format'

type AfterHoursUiMovesProps = {
  /** Names the last exchange close, where the first move starts from. */
  sinceCloseLabel: string
  /** Move of the token on Solana since the last exchange close, in percent; null when unknown. */
  sinceClosePct: number | null
  /** Move since the article came out, in percent; null when unknown. */
  sincePublishPct: number | null
  /** The move since the close before the article, shown as a third line when that close is not the last one. */
  beforeArticle?: { label: string; percent: number | null }
}

function Move({ label, percent }: { label: string; percent: number | null }) {
  return (
    <View className="flex-1 gap-1">
      <Text className="text-caption text-app-faint">{label}</Text>
      {percent === null ? (
        <Text className="text-caption text-app-muted">{UNPRICED}</Text>
      ) : (
        <ChangeText className="text-label" percent={percent} />
      )}
    </View>
  )
}

export function AfterHoursUiMoves({
  beforeArticle,
  sinceCloseLabel,
  sinceClosePct,
  sincePublishPct,
}: AfterHoursUiMovesProps) {
  return (
    <View className="gap-3">
      <View className="flex-row gap-3">
        <Move label={sinceCloseLabel} percent={sinceClosePct} />
        <Move label="Since the article" percent={sincePublishPct} />
      </View>
      {beforeArticle === undefined ? null : (
        <View className="flex-row">
          <Move label={beforeArticle.label} percent={beforeArticle.percent} />
        </View>
      )}
    </View>
  )
}
