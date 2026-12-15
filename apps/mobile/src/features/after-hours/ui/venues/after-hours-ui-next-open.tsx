import type { NextOpen } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { marketClock } from '@/config'
import { Card, CardHeader } from '@/components/ui/data/card'
import { StatTile } from '@/components/ui/data/stat-tile'
import {
  formatEstimatePct,
  formatHoursToOpen,
  rangeBasis,
  trackRecordLine,
} from '@/features/after-hours/util/market/next-open-copy'
import { MINUS } from '@/lib/format/change'

type AfterHoursUiNextOpenProps = { nextOpen: NextOpen }

const toneClass = { up: 'text-app-up', down: 'text-app-down', flat: 'text-app-muted' } as const

function toneOf(gapPct: number): keyof typeof toneClass {
  const text = formatEstimatePct(gapPct)
  return text.startsWith('+') ? 'up' : text.startsWith(MINUS) ? 'down' : 'flat'
}

/**
 * Where the stock is likely to open on Solana, as an estimate with the range of its past errors and how many past opens
 * that range is from, the track record (or when the first grade lands), and a line that it is no advice. While the exchange is open, or for a pool too
 * small for the model, there is no card. With too few past opens at this many hours it says so.
 */
export function AfterHoursUiNextOpen({ nextOpen }: AfterHoursUiNextOpenProps) {
  const { estimate, inputs, status, trackRecord } = nextOpen
  if (status !== 'estimate' && status !== 'not-enough-data') return null

  return (
    <Card testID="next-open">
      <CardHeader meta="Experimental" title="Next open on Solana" />
      <View className="gap-3 px-4 py-4">
        {estimate === null || inputs === null ? (
          <Text className="text-label" testID="next-open-none">
            Not enough data yet to estimate the open from this far out.
          </Text>
        ) : (
          <StatTile
            delta={
              <Text className="text-caption" testID="next-open-range" weight="medium">
                {`Range ${formatEstimatePct(estimate.lowPct)} to ${formatEstimatePct(estimate.highPct)}`}
              </Text>
            }
            label={`Opens ${formatHoursToOpen(inputs.hoursToOpen)}`}
            size="display"
            value={formatEstimatePct(estimate.gapPct)}
            valueClassName={toneClass[toneOf(estimate.gapPct)]}
            valueTestID="next-open-gap"
          />
        )}
        <View className="gap-1">
          {estimate === null ? null : <Text className="text-caption text-app-muted">{rangeBasis(estimate)}</Text>}
          <Text className="text-caption text-app-muted" testID="next-open-track-record">
            {trackRecordLine(trackRecord.ticker, trackRecord.all, nextOpen.market.nextOpenAt, marketClock.timeZone)}
          </Text>
          <Text className="text-caption text-app-faint">
            An experiment, not a quote: measured on Solana against the pool price at the last close, and graded after
            each open. Not advice. Data by CoinGecko.
          </Text>
        </View>
      </View>
    </Card>
  )
}
