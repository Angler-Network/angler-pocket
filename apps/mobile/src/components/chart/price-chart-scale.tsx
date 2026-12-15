import { Paragraph, RoundedRect } from '@shopify/react-native-skia'
import { useMemo } from 'react'
import type { ChartBounds } from 'victory-native'

import type { PriceChartTheme } from '@/components/chart/price-chart-theme'
import { type ChartText, chartText, useChartFonts } from '@/components/chart/price-chart-text'
import { formatPrice } from '@/lib/format/format'
import { type Band, bandAround, closeChipBand, ticksClearOf } from '@/lib/chart/price-chart-layout'
import { formatTick, type PriceTicks } from '@/lib/chart/price-scale'

// The scale and its chips, in dp. The chip is the 20 dp chip of the crosshair price (h-5, px-1.5, rounded-control).
const SCALE_TEXT_SIZE = 11
const CHIP_TEXT_SIZE = 12
const CHIP_HEIGHT = 20
const CHIP_PADDING = 6
const CHIP_RADIUS = 8
/** Room between the end of the price line and the scale. */
export const SCALE_GAP = 4
const SCALE_END_INSET = 8

type PriceScaleText = {
  ticks: { value: number; text: ChartText }[]
  tag: ChartText
  close: ChartText | null
  /** The width of a chip on the scale; the crosshair price takes the same. */
  chipWidth: number
  /** The room the scale takes at the right of the chart. */
  width: number
}

type PriceScaleInput = {
  ticks: PriceTicks
  lastPrice: number
  /** The price of the dashed reference line, for example the close of the exchange. */
  referencePrice?: number
  theme: PriceChartTheme
}

/** The text of the price scale, measured. Null while the font loads. */
export function usePriceScaleText({ lastPrice, referencePrice, theme, ticks }: PriceScaleInput): PriceScaleText | null {
  const fonts = useChartFonts()

  return useMemo(() => {
    if (fonts === null) return null
    const scaleStyle = { color: theme.scaleText, size: SCALE_TEXT_SIZE, weight: 'regular' } as const
    const tickTexts = ticks.values.map((value) => ({
      value,
      text: chartText(fonts, formatTick(value, ticks.decimals), scaleStyle),
    }))
    const tag = chartText(fonts, formatPrice(lastPrice), {
      color: theme.tagText,
      size: CHIP_TEXT_SIZE,
      weight: 'medium',
    })
    const close =
      referencePrice === undefined
        ? null
        : chartText(fonts, formatPrice(referencePrice), {
            color: theme.referenceText,
            size: CHIP_TEXT_SIZE,
            weight: 'medium',
          })
    const textWidth = Math.max(tag.width, close?.width ?? 0, ...tickTexts.map((tick) => tick.text.width))
    const chipWidth = textWidth + 2 * CHIP_PADDING
    return { ticks: tickTexts, tag, close, chipWidth, width: SCALE_GAP + chipWidth + SCALE_END_INSET }
  }, [fonts, lastPrice, referencePrice, theme, ticks])
}

type PriceScaleLayerProps = {
  bounds: ChartBounds
  canvasHeight: number
  lastPrice: number
  referencePrice?: number
  scale: PriceScaleText
  theme: PriceChartTheme
  yScale: (price: number) => number
}

/**
 * The prices at the right of the chart, the chip of the close price at its dashed line and the tag at the last price.
 * It is drawn outside the plot, where the chart does not clip. A scale label under a chip is left out.
 */
export function PriceScaleLayer({
  bounds,
  canvasHeight,
  lastPrice,
  referencePrice,
  scale,
  theme,
  yScale,
}: PriceScaleLayerProps) {
  const chipLeft = bounds.right + SCALE_GAP
  const textLeft = chipLeft + CHIP_PADDING
  const tagBand = bandAround(yScale(lastPrice), CHIP_HEIGHT)
  const closeBand =
    referencePrice === undefined
      ? null
      : closeChipBand({
          canvas: { top: 0, bottom: canvasHeight },
          chipHeight: CHIP_HEIGHT,
          lineY: yScale(referencePrice),
          tag: tagBand,
        })
  const chips = closeBand === null ? [tagBand] : [tagBand, closeBand]
  const ticks = scale.ticks.map((tick) => ({ ...tick, y: yScale(tick.value) }))
  const tickHeight = scale.ticks[0]?.text.height ?? 0

  return (
    <>
      {ticksClearOf(ticks, chips, tickHeight).map(({ text, value, y }) => (
        <Paragraph key={value} paragraph={text.paragraph} width={text.width} x={textLeft} y={y - text.height / 2} />
      ))}
      {scale.close === null || closeBand === null ? null : (
        <Chip band={closeBand} fill={theme.reference} left={chipLeft} text={scale.close} width={scale.chipWidth} />
      )}
      <Chip band={tagBand} fill={theme.tagFill} left={chipLeft} text={scale.tag} width={scale.chipWidth} />
    </>
  )
}

type ChipProps = { band: Band; fill: string; left: number; text: ChartText; width: number }

function Chip({ band, fill, left, text, width }: ChipProps) {
  return (
    <>
      <RoundedRect color={fill} height={band.bottom - band.top} r={CHIP_RADIUS} width={width} x={left} y={band.top} />
      <Paragraph
        paragraph={text.paragraph}
        width={text.width}
        x={left + CHIP_PADDING}
        y={(band.top + band.bottom - text.height) / 2}
      />
    </>
  )
}
