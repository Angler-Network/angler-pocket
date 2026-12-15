import type { AllVenues, StockVenues, StockVersions } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { Card, CardHeader } from '@/components/ui/data/card'
import { DetailRow } from '@/components/ui/data/detail-row'
import { TableHeader, TableRow } from '@/components/ui/data/table'
import { STOCK_VERSION_MIN_LIQUIDITY_USD } from '@/config'
import { AfterHoursUiVersions } from '@/features/after-hours/ui/venues/after-hours-ui-versions'
import { formatChange } from '@/lib/format/change'
import { venueSummary } from '@/features/after-hours/util/versions/venue-summary'
import { formatPrice, formatUsdCompact } from '@/lib/format/format'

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
const VENUE_COLUMNS = [
  { label: 'Venue', className: 'min-w-0 flex-1' },
  { label: '24h volume', align: 'right' },
] as const

/**
 * Where the stock trades beyond the Solana pool, as an Angler list card: the all-venue price and the gap of the pool to it,
 * then the largest venues as a table. The tokenized versions on Solana follow in a card of their own. Shows only the parts
 * that have data, and nothing when none has.
 */
export function AfterHoursUiWhereItTrades({
  allVenues,
  onOpenVersion,
  venues,
  venuesLoading,
  versions,
}: AfterHoursUiWhereItTradesProps) {
  const hasPrice = allVenues !== undefined && allVenues !== null
  const hasVenues = hasPrice || venues !== null || venuesLoading
  if (!hasVenues && versions === null) return null

  return (
    <View className="gap-4">
      {hasVenues ? (
        <Card testID="where-it-trades">
          <CardHeader meta={venues === null ? undefined : venueSummary(venues)} title="Where it trades" />
          {hasPrice ? (
            <View className="gap-1 border-b border-app-hairline px-4 py-3" testID="all-venues">
              <DetailRow label="All venues" value={formatPrice(allVenues.priceUsd)} />
              <DetailRow label="Solana pool" value={formatChange(allVenues.poolGapPct)} />
            </View>
          ) : null}
          {venues !== null || venuesLoading ? <TableHeader columns={VENUE_COLUMNS} /> : null}
          {venues !== null
            ? venues.top.map((venue, index) => (
                <TableRow key={`${index}-${venue.name}`}>
                  <Text className="min-w-0 flex-1 text-label" numberOfLines={1}>
                    {venue.name}
                  </Text>
                  <Text className="text-right text-label" weight="medium">
                    {formatUsdCompact(venue.volumeUsd)}
                  </Text>
                </TableRow>
              ))
            : venuesLoading
              ? Array.from({ length: SKELETON_ROWS }, (_, index) => (
                  <TableRow key={index}>
                    <View className="h-3 w-32 flex-1 rounded-control bg-app-chip" />
                    <View className="h-3 w-14 rounded-control bg-app-chip" />
                  </TableRow>
                ))
              : null}
          <Text className="px-4 py-3 text-caption text-app-faint">
            Data by CoinGecko. The Solana pool gap is our calculation.
          </Text>
        </Card>
      ) : null}
      {versions === null ? null : (
        <AfterHoursUiVersions
          minLiquidityUsd={STOCK_VERSION_MIN_LIQUIDITY_USD}
          onOpen={onOpenVersion}
          versions={versions}
        />
      )}
    </View>
  )
}
