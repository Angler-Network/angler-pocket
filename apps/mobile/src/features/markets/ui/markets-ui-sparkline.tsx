import { View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { useCSSVariable } from 'uniwind'

import { sparkline } from '@/config'
import { hasSparkline, sparklinePath } from '@/features/markets/util/sparkline'
import { getChangeDirection } from '@/lib/change'

const TONE_COLOR = {
  up: '--color-app-up',
  down: '--color-app-down',
  flat: '--color-app-muted',
} as const

type MarketsUiSparklineProps = {
  /** The prices since the last close, oldest first. */
  series: readonly number[]
  /** The move of the series, in percent: it colors the line, grey for a move of 0.00%. */
  movePct: number | null
}

/** The line of a stock since the close, small enough for a row; nothing for a series with no line in it. */
export function MarketsUiSparkline({ movePct, series }: MarketsUiSparklineProps) {
  const stroke = useCSSVariable(TONE_COLOR[getChangeDirection(movePct ?? 0)])
  if (!hasSparkline(series)) return null

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID="sparkline">
      <Svg height={sparkline.height} width={sparkline.width}>
        <Path
          d={sparklinePath(series, sparkline)}
          fill="none"
          stroke={typeof stroke === 'string' ? stroke : 'transparent'}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={sparkline.strokeWidth}
        />
      </Svg>
    </View>
  )
}
