import { DashPathEffect, Line as SkiaLine, LinearGradient, vec } from '@shopify/react-native-skia'
import { memo, useCallback, useMemo, useState } from 'react'
import { View } from 'react-native'
import { runOnJS, useAnimatedReaction } from 'react-native-reanimated'
import { Area, CartesianChart, Line, useChartPressState } from 'victory-native'

import { Crosshair, CrosshairLabel } from '@/components/chart/price-chart-crosshair'
import { PriceScaleLayer, SCALE_GAP, usePriceScaleText } from '@/components/chart/price-chart-scale'
import type { PriceChartTheme } from '@/components/chart/price-chart-theme'
import type { ChartPoint } from '@/lib/chart/chart-points'
import { priceTicks } from '@/lib/chart/price-scale'

export const PRICE_CHART_HEIGHT = 200
// The line, the dashes and the grid of the Angler chart library.
const DASH_INTERVALS = [3, 3]
const LINE_WIDTH = 1.5
const GRID_WIDTH = 1
const TIME_GRID_LINES = 4
// Room above the highest and under the lowest price, in dp: a tag on either is not cut.
const DOMAIN_PADDING = { top: 16, bottom: 16, left: 0, right: 0 }
const FLAT_PADDING_SHARE = 0.001
const NO_FRAME = { lineWidth: 0 }

type PriceChartProps = {
  /** Keep the array identity while the data is the same: the chart redraws when it changes. */
  points: ChartPoint[]
  theme: PriceChartTheme
  /** The time of the point under the finger, or null when the finger lifts. */
  onActiveTimeChange: (time: number | null) => void
  /** A price to mark with a dashed line across the chart, for example the close of the exchange. */
  referencePriceUsd?: number
}

/** The prices the chart spans: the line and the reference price, widened a little when they are all the same. */
function priceDomain(points: ChartPoint[], referencePriceUsd: number | undefined): [number, number] {
  const prices = points.map((point) => point.close)
  if (referencePriceUsd !== undefined) prices.push(referencePriceUsd)
  const low = Math.min(...prices)
  const high = Math.max(...prices)
  const flat = high === low ? high * FLAT_PADDING_SHARE : 0
  return [low - flat, high + flat]
}

function PriceChartView({ onActiveTimeChange, points, referencePriceUsd, theme }: PriceChartProps) {
  const { isActive, state } = useChartPressState({ x: 0, y: { close: 0 } })
  const [width, setWidth] = useState(0)
  // The chart is drawn at the width this view has now, not at the width its first layout had: a card that is capped
  // after the first pass (large screens) would otherwise keep a stale canvas.
  const size = useMemo(() => ({ width, height: PRICE_CHART_HEIGHT }), [width])
  const lastPrice = points[points.length - 1]?.close ?? 0

  // The scale takes the reference price in with the line, so the dashed line stays inside the chart.
  const domain = useMemo(() => priceDomain(points, referencePriceUsd), [points, referencePriceUsd])
  const chartDomain = useMemo(() => ({ y: domain }), [domain])
  const ticks = useMemo(() => priceTicks(domain[0], domain[1]), [domain])
  const scale = usePriceScaleText({ lastPrice, referencePrice: referencePriceUsd, theme, ticks })

  const xAxis = useMemo(
    () => ({ font: null, lineColor: theme.grid, lineWidth: GRID_WIDTH, tickCount: TIME_GRID_LINES }),
    [theme.grid],
  )
  // The grid lines run at the prices of the scale; their labels are drawn by the scale layer.
  const yAxis = useMemo(
    () => [
      {
        axisSide: 'right' as const,
        font: null,
        lineColor: theme.grid,
        lineWidth: GRID_WIDTH,
        tickCount: ticks.values.length,
        tickValues: ticks.values,
      },
    ],
    [theme.grid, ticks],
  )
  const padding = useMemo(() => ({ right: scale?.width ?? 0 }), [scale])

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
          chartPressState={state}
          data={points}
          domain={chartDomain}
          domainPadding={DOMAIN_PADDING}
          frame={NO_FRAME}
          padding={padding}
          xAxis={xAxis}
          xKey="time"
          yAxis={yAxis}
          yKeys={['close']}
          // The children are clipped to the plot; the scale lives in the room at its right.
          renderOutside={({ canvasSize, chartBounds, yScale }) =>
            scale === null ? null : (
              <PriceScaleLayer
                bounds={chartBounds}
                canvasHeight={canvasSize.height}
                lastPrice={lastPrice}
                referencePrice={referencePriceUsd}
                scale={scale}
                theme={theme}
                yScale={yScale}
              />
            )
          }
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
      {isActive && scale !== null ? (
        <CrosshairLabel
          left={width - scale.width + SCALE_GAP}
          minWidth={scale.chipWidth}
          price={state.y.close.value}
          y={state.y.close.position}
        />
      ) : null}
    </View>
  )
}

/** Memoized so a crosshair step, which updates the price shown above the chart, does not rebuild it. */
export const PriceChart = memo(PriceChartView)
