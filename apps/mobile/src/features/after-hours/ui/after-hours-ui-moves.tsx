import { View } from 'react-native'

import { ChangeBadge } from '@/components/change-badge'
import { Text } from '@/components/text'
import { UNPRICED } from '@/lib/format'

type AfterHoursUiMovesProps = {
  /** Names the close the first move starts from. */
  sinceCloseLabel: string
  /** Move of the token on Solana since the last exchange close, in percent; null when unknown. */
  sinceClosePct: number | null
  /** Move since the article came out, in percent; null when unknown. */
  sincePublishPct: number | null
}

function Move({ label, percent }: { label: string; percent: number | null }) {
  return (
    <View className="flex-1 gap-1">
      <Text className="text-xs text-app-faint">{label}</Text>
      {percent === null ? (
        <Text className="text-xs text-app-muted">{UNPRICED}</Text>
      ) : (
        <ChangeBadge percent={percent} />
      )}
    </View>
  )
}

export function AfterHoursUiMoves({ sinceCloseLabel, sinceClosePct, sincePublishPct }: AfterHoursUiMovesProps) {
  return (
    <View className="flex-row gap-3">
      <Move label={sinceCloseLabel} percent={sinceClosePct} />
      <Move label="Since the article" percent={sincePublishPct} />
    </View>
  )
}
