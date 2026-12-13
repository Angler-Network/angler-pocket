import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { BrandLockup } from '@/components/brand-mark'
import { GradientBackdrop } from '@/components/gradient-backdrop'
import { Icon } from '@/components/icon'
import { Text } from '@/components/text'
import type { MarketHeaderText } from '@/features/markets/util/market-clock'

type MarketsUiHeaderProps = {
  /** Null while the feed has not loaded: the header shows grey bars instead. */
  clock: MarketHeaderText | null
  /** "53 stocks trading on Solana · 2 with news since the close"; null when there is nothing to count. */
  countLine: string | null
  /** Recorded data names the time of the recording; live data is of now and has none. */
  asOfLabel: string | null
  /** "Updated 2m ago", while the board on the screen is the saved one and the new one is on its way; otherwise null. */
  updatedLine: string | null
  /** The wallet chip: on the brand line above the title, so the title has the full width. */
  trailing?: ReactNode
  onSearch: () => void
}

/** The market clock: night when the exchange is closed, day when it is open. */
export function MarketsUiHeader({
  asOfLabel,
  clock,
  countLine,
  onSearch,
  trailing,
  updatedLine,
}: MarketsUiHeaderProps) {
  const { top } = useSafeAreaInsets()

  return (
    <View className="overflow-hidden" testID="markets-header">
      <GradientBackdrop from={clock?.isOpen === true ? '--color-app-day' : '--color-app-night'} />
      <View className="gap-2 px-4 pb-4" style={{ paddingTop: top + 8 }}>
        <View className="flex-row items-center gap-1">
          <View className="min-w-0 flex-1">
            <BrandLockup />
          </View>
          <Pressable
            accessibilityLabel="Search stocks"
            accessibilityRole="button"
            className="size-12 items-center justify-center rounded-control active:bg-app-chip"
            onPress={onSearch}
            testID="search-button"
          >
            <Icon colorClassName="accent-app-ink" name="search" size={22} />
          </Pressable>
          {trailing}
        </View>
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
                {updatedLine === null ? null : (
                  <Text className="text-caption text-app-faint" testID="board-updated">
                    {updatedLine}
                  </Text>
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
