import type { StockVersion, StockVersions } from '@angler-pocket/shared'
import { Pressable, View } from 'react-native'

import { Text } from '@/components/text'
import { formatGapPct } from '@/features/after-hours/util/format-gap'
import { cheapestWithLiquidity } from '@/features/after-hours/util/stock-versions'
import { formatPrice, formatUsdCompact, UNPRICED } from '@/lib/format'
import { formatStockSymbol } from '@/lib/stock-symbol'

type AfterHoursUiVersionsProps = {
  versions: StockVersions
  /** A version is the one to buy when its pool holds at least this much (USD) and its price is the lowest of those. */
  minLiquidityUsd: number
  /** Opens the quote of the version with this mint. */
  onOpen: (mint: string) => void
}

// Short enough for the line under the issuer; the info sheet and docs explain the rule.
const UNRELIABLE_NOTE = { thin_pool: 'Thin pool', price_gap: 'Price off' } as const
const PRICE_COLUMN = 'w-20 text-right'
// A price of four digits and cents can be wider than its column: it shrinks this far instead of wrapping.
const PRICE_MIN_SCALE = 0.8
const GAP_COLUMN = 'w-16 text-right'
const VOLUME_COLUMN = 'w-14 text-right'

function Header() {
  return (
    <View className="h-8 flex-row items-center gap-1">
      <Text className="min-w-0 flex-1 text-caption text-app-faint">Issuer</Text>
      <Text className={`${PRICE_COLUMN} text-caption text-app-faint`}>Price</Text>
      <Text className={`${GAP_COLUMN} text-caption text-app-faint`}>Gap</Text>
      <Text className={`${VOLUME_COLUMN} text-caption text-app-faint`}>24h vol</Text>
    </View>
  )
}

type RowProps = { version: StockVersion; ticker: string; isCheapest: boolean; onOpen: (mint: string) => void }

function Row({ isCheapest, onOpen, ticker, version }: RowProps) {
  const { token } = version
  // A version with no reliable price is listed for completeness, but it shows no price and cannot be quoted.
  const reliable = version.unreliable === null && token.priceUsd !== null
  const tappable = reliable
  return (
    <Pressable
      accessibilityLabel={`${version.issuerName} ${token.symbol}`}
      accessibilityRole={tappable ? 'button' : 'text'}
      className="min-h-12 flex-row items-center gap-1 border-t border-app-hairline py-1.5 active:bg-app-chip"
      disabled={!tappable}
      onPress={() => onOpen(token.mint)}
      testID="stock-version"
    >
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} weight="semibold">
          {version.issuerName}
        </Text>
        <Text className="text-caption text-app-faint" numberOfLines={1}>
          {formatStockSymbol(token.symbol, ticker)}
          {version.unreliable === null ? null : ` · ${UNRELIABLE_NOTE[version.unreliable]}`}
          {isCheapest ? (
            <Text className="text-caption text-app-accent" weight="medium">
              {' · Cheapest'}
            </Text>
          ) : null}
        </Text>
      </View>
      <Text
        adjustsFontSizeToFit
        className={PRICE_COLUMN}
        minimumFontScale={PRICE_MIN_SCALE}
        numberOfLines={1}
        weight="medium"
      >
        {!reliable || token.priceUsd === null ? UNPRICED : formatPrice(token.priceUsd)}
      </Text>
      <Text className={`${GAP_COLUMN} text-label text-app-muted`}>
        {!reliable || version.gapPct === null ? UNPRICED : formatGapPct(version.gapPct)}
      </Text>
      <Text className={`${VOLUME_COLUMN} text-label text-app-muted`}>
        {version.volume24hUsd === null ? UNPRICED : formatUsdCompact(version.volume24hUsd)}
      </Text>
    </Pressable>
  )
}

/**
 * Every tokenized version of the stock on Solana: issuer, price, the pool's gap to the all-venue price and the 24 hour
 * volume. The cheapest version with enough liquidity is marked. A stock with one version has its one row, with no header.
 */
export function AfterHoursUiVersions({ minLiquidityUsd, onOpen, versions }: AfterHoursUiVersionsProps) {
  if (versions.versions.length === 0) return null
  const cheapest = cheapestWithLiquidity(versions.versions, minLiquidityUsd)

  return (
    <View testID="stock-versions">
      {versions.versions.length > 1 ? <Header /> : null}
      {versions.versions.map((version) => (
        <Row
          isCheapest={version.token.mint === cheapest}
          key={version.token.mint}
          onOpen={onOpen}
          ticker={versions.ticker}
          version={version}
        />
      ))}
    </View>
  )
}
