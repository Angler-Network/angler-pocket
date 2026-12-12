import type { ReactNode } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { GradientBackdrop } from '@/components/gradient-backdrop'
import { Icon } from '@/components/icon'
import { Text } from '@/components/text'
import type { MarketHeaderText } from '@/features/markets/util/market-clock'

type MarketsUiHeaderProps = {
  /** Null while the feed has not loaded: the header shows grey bars instead. */
  clock: MarketHeaderText | null
  /** "41 stocks trading on Solana now"; null when there is nothing to count. */
  countLine: string | null
  /** Recorded data names the time of the recording; live data is of now and has none. */
  asOfLabel: string | null
  /** The wallet chip: on its own line above the title, so the title has the full width. */
  trailing?: ReactNode
}

/** The market clock: night when the exchange is closed, day when it is open. */
export function MarketsUiHeader({ asOfLabel, clock, countLine, trailing }: MarketsUiHeaderProps) {
  const { top } = useSafeAreaInsets()

  return (
    <View className="overflow-hidden" testID="markets-header">
      <GradientBackdrop from={clock?.isOpen === true ? '--color-app-day' : '--color-app-night'} />
      <View className="gap-2 px-4 pb-4" style={{ paddingTop: top + 8 }}>
        {trailing === undefined ? null : <View className="items-end">{trailing}</View>}
        <View className="flex-row items-start gap-3">
          {clock === null ? (
            <HeaderSkeleton />
          ) : (
            <>
              <Icon colorClassName="accent-app-ink" name={clock.isOpen ? 'sunny' : 'moon'} size={28} />
              <View className="min-w-0 flex-1 gap-0.5">
                <Text className="text-title" numberOfLines={1} weight="semibold">
                  {clock.title}
                </Text>
                <Text className="text-label text-app-ink/85" weight="medium">
                  {clock.label}
                </Text>
                {countLine === null ? null : (
                  <Text className="text-label text-app-ink/85" weight="medium">
                    {countLine}
                  </Text>
                )}
                {asOfLabel === null ? null : (
                  <Text className="text-caption text-app-faint">Recorded data, as of {asOfLabel}</Text>
                )}
              </View>
            </>
          )}
        </View>
      </View>
    </View>
  )
}

function HeaderSkeleton() {
  return (
    <>
      <View className="size-7 rounded-full bg-app-chip" />
      <View className="flex-1 gap-2 pt-1" testID="header-skeleton">
        <View className="h-5 w-52 rounded-control bg-app-chip" />
        <View className="h-4 w-64 rounded-control bg-app-chip" />
      </View>
    </>
  )
}
