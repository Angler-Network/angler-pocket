import type { NextOpen } from '@angler-pocket/shared'
import { View } from 'react-native'

import { Card } from '@/components/ui/card'
import { Text } from '@/components/text'
import {
  formatEstimatePct,
  formatHoursToOpen,
  rangeBasis,
  trackRecordLine,
} from '@/features/after-hours/util/next-open-copy'
import { MINUS } from '@/lib/change'
import { cn } from '@/lib/cn'

type AfterHoursUiNextOpenProps = { nextOpen: NextOpen }

const toneClass = { up: 'text-app-up', down: 'text-app-down', flat: 'text-app-muted' } as const

function toneOf(gapPct: number): keyof typeof toneClass {
  const text = formatEstimatePct(gapPct)
  return text.startsWith('+') ? 'up' : text.startsWith(MINUS) ? 'down' : 'flat'
}

/**
 * Where the stock is likely to open on Solana, as an estimate with the range of its past errors and how many past opens
 * that range is from, the track record, and a line that it is no advice. While the exchange is open, or for a pool too
 * small for the model, there is no card. With too few past opens at this many hours it says so.
 */
export function AfterHoursUiNextOpen({ nextOpen }: AfterHoursUiNextOpenProps) {
  const { estimate, inputs, status, trackRecord } = nextOpen
  if (status !== 'estimate' && status !== 'not-enough-data') return null

  return (
    <Card className="gap-2 p-4" testID="next-open">
      <Text className="text-label text-app-muted" weight="medium">
        Next open on Solana, estimate
      </Text>
      {estimate === null || inputs === null ? (
        <Text className="text-label" testID="next-open-none">
          Not enough data yet to estimate the open from this far out.
        </Text>
      ) : (
        <>
          <View className="flex-row items-baseline justify-between gap-3">
            <Text
              className={cn('text-display', toneClass[toneOf(estimate.gapPct)])}
              testID="next-open-gap"
              weight="semibold"
            >
              {formatEstimatePct(estimate.gapPct)}
            </Text>
            <Text className="shrink text-label text-app-muted">{`Opens ${formatHoursToOpen(inputs.hoursToOpen)}`}</Text>
          </View>
          <Text className="text-label" testID="next-open-range" weight="medium">
            {`Range ${formatEstimatePct(estimate.lowPct)} to ${formatEstimatePct(estimate.highPct)}`}
          </Text>
          <Text className="text-caption text-app-muted">{rangeBasis(estimate)}</Text>
        </>
      )}
      <Text className="text-label text-app-muted" testID="next-open-track-record">
        {trackRecordLine(trackRecord.ticker, trackRecord.all)}
      </Text>
      <Text className="text-caption text-app-faint">
        Measured on Solana against the last close; an estimate, not advice. Data by CoinGecko.
      </Text>
    </Card>
  )
}
