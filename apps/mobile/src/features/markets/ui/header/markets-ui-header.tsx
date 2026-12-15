import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { BrandLockup } from '@/components/brand/brand-mark'
import { GradientBackdrop } from '@/features/markets/ui/header/markets-ui-gradient-backdrop'
import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { MarketsUiStatusPill } from '@/features/markets/ui/header/markets-ui-status-pill'
import type { MarketHeaderText } from '@/features/after-hours/util/phase/market-clock'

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

/** The market clock: night when the exchange is closed, day when it is open, with a status pill and the next bell. */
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
        {clock === null ? (
          <HeaderSkeleton />
        ) : (
          <View className="gap-1">
            <Text className="text-title" numberOfLines={1} weight="semibold">
              {clock.title}
            </Text>
            <View className="flex-row items-center gap-2">
              {clock.isOpen === null ? null : <MarketsUiStatusPill isOpen={clock.isOpen} />}
              <Text className="min-w-0 flex-1 text-label text-app-ink/85" testID="market-next-bell" weight="medium">
                {clock.label}
              </Text>
            </View>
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
        )}
      </View>
    </View>
  )
}

function HeaderSkeleton() {
  return (
    <View className="gap-2 pt-1" testID="header-skeleton">
      <View className="h-5 w-52 rounded-control bg-app-chip" />
      <View className="h-4 w-64 rounded-control bg-app-chip" />
    </View>
  )
}
