import type { StockVersion, StockVersions } from '@angler-pocket/shared'
import { Pressable, View } from 'react-native'

import { Text } from '@/components/ui/text'
import { Badge, type BadgeTone } from '@/components/ui/chips/badge'
import { Card, CardHeader } from '@/components/ui/data/card'
import { TableHeader, TableRow } from '@/components/ui/data/table'
import { formatChange } from '@/lib/format/change'
import { cheapestWithLiquidity } from '@/features/after-hours/util/versions/stock-versions'
import { formatPrice, formatUsdCompact, UNPRICED } from '@/lib/format/format'
import { formatStockSymbol } from '@/lib/market/stock-symbol'

type AfterHoursUiVersionsProps = {
  versions: StockVersions
  /** A version is the one to buy when its pool holds at least this much (USD) and its price is the lowest of those. */
  minLiquidityUsd: number
  /** Opens the quote of the version with this mint. */
  onOpen: (mint: string) => void
}

// Short enough for a badge; the info sheet and docs explain the rule. Both are warnings: the version is not quoted.
const UNRELIABLE_NOTE = { thin_pool: 'Thin pool', price_gap: 'Price off' } as const
const UNRELIABLE_TONE: BadgeTone = 'warn'
const PRICE_COLUMN = 'w-20 text-right'
const GAP_COLUMN = 'w-14 text-right'
const VOLUME_COLUMN = 'w-14 text-right'
// A price of four digits and cents can be wider than its column: it shrinks this far instead of wrapping.
const PRICE_MIN_SCALE = 0.8

const columns = [
  { label: 'Issuer', className: 'min-w-0 flex-1' },
  { label: 'Price', align: 'right', className: PRICE_COLUMN },
  { label: 'Gap', align: 'right', className: GAP_COLUMN },
  { label: '24h vol', align: 'right', className: VOLUME_COLUMN },
] as const

type RowProps = {
  version: StockVersion
  ticker: string
  isCheapest: boolean
  last: boolean
  onOpen: (mint: string) => void
}

function Row({ isCheapest, last, onOpen, ticker, version }: RowProps) {
  const { token } = version
  // A version with no reliable price is listed for completeness, but it shows no price and cannot be quoted.
  const reliable = version.unreliable === null && token.priceUsd !== null
  return (
    <Pressable
      accessibilityLabel={`${version.issuerName} ${token.symbol}`}
      accessibilityRole={reliable ? 'button' : 'text'}
      className="active:bg-app-selected"
      disabled={!reliable}
      onPress={() => onOpen(token.mint)}
      testID="stock-version"
    >
      <TableRow last={last}>
        <View className="min-w-0 flex-1 gap-1">
          <Text className="text-label" numberOfLines={1} weight="semibold">
            {version.issuerName}
          </Text>
          <View className="flex-row flex-wrap items-center gap-1.5">
            <Text className="text-caption text-app-muted" numberOfLines={1}>
              {formatStockSymbol(token.symbol, ticker)}
            </Text>
            {version.unreliable === null ? null : (
              <Badge label={UNRELIABLE_NOTE[version.unreliable]} tone={UNRELIABLE_TONE} />
            )}
            {isCheapest ? <Badge label="Cheapest" tone="accent" /> : null}
          </View>
        </View>
        <Text
          adjustsFontSizeToFit
          className={`${PRICE_COLUMN} text-label`}
          minimumFontScale={PRICE_MIN_SCALE}
          numberOfLines={1}
          weight="medium"
        >
          {!reliable || token.priceUsd === null ? UNPRICED : formatPrice(token.priceUsd)}
        </Text>
        <Text className={`${GAP_COLUMN} text-label text-app-muted`} numberOfLines={1}>
          {!reliable || version.gapPct === null ? UNPRICED : formatChange(version.gapPct)}
        </Text>
        <Text className={`${VOLUME_COLUMN} text-label text-app-muted`} numberOfLines={1}>
          {version.volume24hUsd === null ? UNPRICED : formatUsdCompact(version.volume24hUsd)}
        </Text>
      </TableRow>
    </Pressable>
  )
}

/**
 * Every tokenized version of the stock on Solana, as an Angler table in a list card: issuer, price, the pool's gap to the
 * all-venue price and the 24 hour volume. The cheapest version with enough liquidity has a badge.
 */
export function AfterHoursUiVersions({ minLiquidityUsd, onOpen, versions }: AfterHoursUiVersionsProps) {
  const count = versions.versions.length
  if (count === 0) return null
  const cheapest = cheapestWithLiquidity(versions.versions, minLiquidityUsd)

  return (
    <Card testID="stock-versions">
      <CardHeader meta={String(count)} title="Versions on Solana" />
      <TableHeader columns={columns} />
      {versions.versions.map((version, index) => (
        <Row
          isCheapest={version.token.mint === cheapest}
          key={version.token.mint}
          last={index === count - 1}
          onOpen={onOpen}
          ticker={versions.ticker}
          version={version}
        />
      ))}
    </Card>
  )
}
