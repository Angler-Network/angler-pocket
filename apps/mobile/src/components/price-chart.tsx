import { Circle, DashPathEffect, Line as SkiaLine, LinearGradient, vec } from '@shopify/react-native-skia'
import { memo, useCallback, useMemo, useState } from 'react'
import { View } from 'react-native'
import Animated, {
  runOnJS,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
} from 'react-native-reanimated'
import { Area, CartesianChart, Line, useChartPressState } from 'victory-native'

import type { PriceChartTheme } from '@/components/price-chart-theme'
import { Text } from '@/components/text'
import type { ChartPoint } from '@/lib/chart-points'
import { formatPrice } from '@/lib/format'

export const PRICE_CHART_HEIGHT = 200
// The line, the dashes and the label of the Angler chart library.
const DASH_INTERVALS = [3, 3]
const LINE_WIDTH = 1.5
const GRID_WIDTH = 1
// The price label on the crosshair: 20 dp high (h-5), centred on the line, a little in from the right edge.
const LABEL_HALF_HEIGHT = 10
const LABEL_INSET = 4
const GRID_TICKS = { x: 4, y: 4 }
const DOT_RADIUS = 4
const DOT_RING_RADIUS = 6
const DOMAIN_PADDING = { top: 16, bottom: 16, left: 0, right: 0 }
const DOMAIN_PADDING_SHARE = 0.08
const FLAT_PADDING_SHARE = 0.001

type PriceChartProps = {
  /** Keep the array identity while the data is the same: the chart redraws when it changes. */
  points: ChartPoint[]
  theme: PriceChartTheme
  /** The time of the point under the finger, or null when the finger lifts. */
  onActiveTimeChange: (time: number | null) => void
  /** A price to mark with a dashed line across the chart, for example the close of the exchange. */
  referencePriceUsd?: number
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

type CrosshairLabelProps = {
  price: SharedValue<number>
  y: SharedValue<number>
}

/**
 * The price under the finger in a chip on the crosshair, as the chart library draws it. It is a view over the canvas with
 * its own state, so a step of the finger redraws the chip and not the chart.
 */
function CrosshairLabel({ price, y }: CrosshairLabelProps) {
  const [shown, setShown] = useState<number | null>(null)
  useAnimatedReaction(
    () => price.value,
    (value, previous) => {
      if (value !== previous) runOnJS(setShown)(value)
    },
  )
  const position = useAnimatedStyle(() => ({ transform: [{ translateY: y.value - LABEL_HALF_HEIGHT }] }))
  if (shown === null) return null

  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, right: LABEL_INSET }, position]}>
      <View className="h-5 justify-center rounded-control bg-app-hairline-strong px-1.5">
        <Text className="text-caption" weight="medium">
          {formatPrice(shown)}
        </Text>
      </View>
    </Animated.View>
  )
}

function PriceChartView({ onActiveTimeChange, points, referencePriceUsd, theme }: PriceChartProps) {
  const { isActive, state } = useChartPressState({ x: 0, y: { close: 0 } })
  const [width, setWidth] = useState(0)
  // The chart is drawn at the width this view has now, not at the width its first layout had: a card that is capped
  // after the first pass (large screens) would otherwise keep a stale canvas.
  const size = useMemo(() => ({ width, height: PRICE_CHART_HEIGHT }), [width])

  // The dashed line must stay inside the chart, so the scale takes its price in with the line. A scale given a domain gets no
  // padding of its own, so the domain is widened here: the top and the bottom of the line are not cut off.
  const domain = useMemo(() => {
    if (referencePriceUsd === undefined) return undefined
    const closes = [...points.map((point) => point.close), referencePriceUsd]
    const low = Math.min(...closes)
    const high = Math.max(...closes)
    const padding = (high - low) * DOMAIN_PADDING_SHARE || high * FLAT_PADDING_SHARE
    return { y: [low - padding, high + padding] as [number, number] }
  }, [points, referencePriceUsd])

  const report = useCallback((time: number | null) => onActiveTimeChange(time), [onActiveTimeChange])
  useAnimatedReaction(
    () => (state.isActive.value ? state.x.value.value : null),
    (time, previous) => {
      if (time !== previous) runOnJS(report)(time)
    },
    [report],
  )

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={{ height: PRICE_CHART_HEIGHT }}>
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
          domain={domain}
          domainPadding={DOMAIN_PADDING}
          xKey="time"
          yKeys={['close']}
        >
          {({ chartBounds, points: series, yScale }) => (
            <>
              {referencePriceUsd === undefined ? null : (
                <SkiaLine
                  color={theme.reference}
                  p1={vec(chartBounds.left, yScale(referencePriceUsd))}
                  p2={vec(chartBounds.right, yScale(referencePriceUsd))}
                  strokeWidth={GRID_WIDTH}
                >
                  <DashPathEffect intervals={DASH_INTERVALS} />
                </SkiaLine>
              )}
              <Area points={series.close} y0={chartBounds.bottom}>
                <LinearGradient
                  colors={[theme.areaFrom, theme.areaTo]}
                  end={vec(0, chartBounds.bottom)}
                  start={vec(0, chartBounds.top)}
                />
              </Area>
              <Line
                color={theme.line}
                points={series.close}
                strokeCap="round"
                strokeJoin="round"
                strokeWidth={LINE_WIDTH}
              />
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
      {isActive ? <CrosshairLabel price={state.y.close.value} y={state.y.close.position} /> : null}
    </View>
  )
}

/** Memoized so a crosshair step, which updates the price shown above the chart, does not rebuild it. */
export const PriceChart = memo(PriceChartView)
