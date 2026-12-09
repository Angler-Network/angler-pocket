import { Circle, Line as SkiaLine, LinearGradient, vec } from '@shopify/react-native-skia'
import { memo, useCallback, useMemo, useState } from 'react'
import { View } from 'react-native'
import { runOnJS, type SharedValue, useAnimatedReaction, useDerivedValue } from 'react-native-reanimated'
import { Area, CartesianChart, Line, useChartPressState } from 'victory-native'

import type { PriceChartTheme } from '@/components/price-chart-theme'
import type { ChartPoint } from '@/lib/chart-points'

const CHART_HEIGHT = 220
const LINE_WIDTH = 2
const GRID_WIDTH = 1
const GRID_TICKS = { x: 4, y: 4 }
const DOT_RADIUS = 4
const DOT_RING_RADIUS = 6
const DOMAIN_PADDING = { top: 16, bottom: 16, left: 0, right: 0 }

type PriceChartProps = {
  /** Keep the array identity while the data is the same: the chart redraws when it changes. */
  points: ChartPoint[]
  theme: PriceChartTheme
  /** The time of the point under the finger, or null when the finger lifts. */
  onActiveTimeChange: (time: number | null) => void
}

type CrosshairProps = {
  bottom: number
  theme: PriceChartTheme
  top: number
  x: SharedValue<number>
  y: SharedValue<number>
}

function Crosshair({ bottom, theme, top, x, y }: CrosshairProps) {
  const from = useDerivedValue(() => vec(x.value, top))
  const to = useDerivedValue(() => vec(x.value, bottom))

  return (
    <>
      <SkiaLine color={theme.crosshair} p1={from} p2={to} strokeWidth={GRID_WIDTH} />
      <Circle color={theme.background} cx={x} cy={y} r={DOT_RING_RADIUS} />
      <Circle color={theme.line} cx={x} cy={y} r={DOT_RADIUS} />
    </>
  )
}

function PriceChartView({ onActiveTimeChange, points, theme }: PriceChartProps) {
  const { isActive, state } = useChartPressState({ x: 0, y: { close: 0 } })
  const [width, setWidth] = useState(0)
  // The chart is drawn at the width this view has now, not at the width its first layout had: a card that is capped
  // after the first pass (large screens) would otherwise keep a stale canvas.
  const size = useMemo(() => ({ width, height: CHART_HEIGHT }), [width])

  const report = useCallback((time: number | null) => onActiveTimeChange(time), [onActiveTimeChange])
  useAnimatedReaction(
    () => (state.isActive.value ? state.x.value.value : null),
    (time, previous) => {
      if (time !== previous) runOnJS(report)(time)
    },
    [report],
  )

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={{ height: CHART_HEIGHT }}>
      {width > 0 ? (
        <CartesianChart
          explicitSize={size}
          axisOptions={{
            font: null,
            lineColor: { frame: 'transparent', grid: theme.grid },
            lineWidth: { frame: 0, grid: GRID_WIDTH },
            tickCount: GRID_TICKS,
          }}
          chartPressState={state}
          data={points}
          domainPadding={DOMAIN_PADDING}
          xKey="time"
          yKeys={['close']}
        >
          {({ chartBounds, points: series }) => (
            <>
              <Area points={series.close} y0={chartBounds.bottom}>
                <LinearGradient
                  colors={[theme.lineFadeFrom, theme.lineFadeTo]}
                  end={vec(0, chartBounds.bottom)}
                  start={vec(0, chartBounds.top)}
                />
              </Area>
              <Line color={theme.line} points={series.close} strokeWidth={LINE_WIDTH} />
              {isActive ? (
                <Crosshair
                  bottom={chartBounds.bottom}
                  theme={theme}
                  top={chartBounds.top}
                  x={state.x.position}
                  y={state.y.close.position}
                />
              ) : null}
            </>
          )}
        </CartesianChart>
      ) : null}
    </View>
  )
}

/** Memoized so a crosshair step, which updates the price shown above the chart, does not rebuild it. */
export const PriceChart = memo(PriceChartView)
