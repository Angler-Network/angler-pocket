import type { AllVenues, StockVenues, StockVersions } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/ui/card'
import { Text } from '@/components/text'
import { STOCK_VERSION_MIN_LIQUIDITY_USD } from '@/config'
import { AfterHoursUiVersions } from '@/features/after-hours/ui/after-hours-ui-versions'
import { formatGapPct } from '@/features/after-hours/util/format-gap'
import { venueSummary } from '@/features/after-hours/util/venue-summary'
import { formatPrice, formatUsdCompact } from '@/lib/format'

type AfterHoursUiWhereItTradesProps = {
  /** Coingecko's price across every tokenized venue, next to the Solana pool; null when there is none. */
  allVenues: AllVenues | null | undefined
  /** The largest venues by 24h volume; null when the backend has none or the read failed. */
  venues: StockVenues | null
  /** The venues are on their way: three grey rows hold their place. */
  venuesLoading: boolean
  /** Every tokenized version of the stock on Solana; null when the backend has none or the read failed. */
  versions: StockVersions | null
  /** Opens the quote of the version with this mint. */
  onOpenVersion: (mint: string) => void
}

const SKELETON_ROWS = 3

function VenueRow({ name, volume }: { name: string; volume: string }) {
  return (
    <View className="h-11 flex-row items-center justify-between gap-4 border-t border-app-hairline">
      <Text className="min-w-0 flex-1" numberOfLines={1}>
        {name}
      </Text>
      <Text className="text-row" weight="semibold">
        {volume}
      </Text>
    </View>
  )
}

function SkeletonRow() {
  return (
    <View className="h-11 flex-row items-center justify-between border-t border-app-hairline">
      <View className="h-4 w-32 rounded-control bg-app-chip" />
      <View className="h-4 w-16 rounded-control bg-app-chip" />
    </View>
  )
}

/**
 * Where the stock trades beyond the Solana pool: the all-venue price and the gap of the pool to it, then the venue count,
 * the volume of all venues and the three largest, then the tokenized versions on Solana. Shows only the parts that have
 * data, and nothing when none has.
 */
export function AfterHoursUiWhereItTrades({
  allVenues,
  onOpenVersion,
  venues,
  venuesLoading,
  versions,
}: AfterHoursUiWhereItTradesProps) {
  const hasPrice = allVenues !== undefined && allVenues !== null
  if (!hasPrice && venues === null && !venuesLoading && versions === null) return null

  return (
    <Card className="gap-2 px-4 pb-2 pt-4" testID="where-it-trades">
      <Text className="text-label text-app-muted" weight="medium">
        Where it trades
      </Text>
      {hasPrice ? (
        <Text className="text-label" testID="all-venues" weight="medium">
          {`All venues ${formatPrice(allVenues.priceUsd)} · Solana pool ${formatGapPct(allVenues.poolGapPct)}`}
        </Text>
      ) : null}
      {venues === null ? null : <Text className="text-label text-app-muted">{venueSummary(venues)}</Text>}
      {venues !== null ? (
        <View>
          {venues.top.map((venue, index) => (
            <VenueRow key={`${index}-${venue.name}`} name={venue.name} volume={formatUsdCompact(venue.volumeUsd)} />
          ))}
        </View>
      ) : venuesLoading ? (
        <View>
          {Array.from({ length: SKELETON_ROWS }, (_, index) => (
            <SkeletonRow key={index} />
          ))}
        </View>
      ) : null}
      {versions === null ? null : (
        <AfterHoursUiVersions
          minLiquidityUsd={STOCK_VERSION_MIN_LIQUIDITY_USD}
          onOpen={onOpenVersion}
          versions={versions}
        />
      )}
      <Text className="pb-2 text-caption text-app-faint">
        Data by CoinGecko. The Solana pool gap is our calculation.
      </Text>
    </Card>
  )
}
