import type { ReactNode } from 'react'
import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { cn } from '@/lib/cn'

type StatTileProps = {
  /** Small and muted above the figure: "Total value", "Next open on Solana". */
  label: string
  /** The figure, in 600; the title and display sizes carry the -0.025em of the brand. */
  value: string
  /** A small line under the figure, for example the move and what it is since. */
  delta?: ReactNode
  /** Larger figure for the one headline number of a screen. */
  size?: 'title' | 'display'
  /** The colour of the figure, for a figure that is a direction; ink when left out. */
  valueClassName?: string
  testID?: string
  valueTestID?: string
}

/** The Angler stat tile: a 12 muted label, the figure in 600 with -0.025em, a small delta line under it. */
export function StatTile({ delta, label, size = 'title', testID, value, valueClassName, valueTestID }: StatTileProps) {
  return (
    <View className="gap-1" testID={testID}>
      <Text className="text-caption text-app-muted">{label}</Text>
      <Text
        className={cn(size === 'display' ? 'text-display' : 'text-title', valueClassName)}
        numberOfLines={1}
        testID={valueTestID}
        weight="semibold"
      >
        {value}
      </Text>
      {delta === undefined ? null : <View className="flex-row flex-wrap items-center gap-x-2">{delta}</View>}
    </View>
  )
}
