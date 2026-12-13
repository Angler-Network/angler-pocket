import { Paragraph, RoundedRect } from '@shopify/react-native-skia'
import { useMemo } from 'react'
import type { ChartBounds } from 'victory-native'

import type { PriceChartTheme } from '@/components/price-chart-theme'
import { type ChartText, chartText, useChartFonts } from '@/components/price-chart-text'
import { formatPrice } from '@/lib/format'
import { type Band, bandAround, closeLabelBand, ticksClearOf } from '@/lib/price-chart-layout'
import { formatTick, type PriceTicks } from '@/lib/price-scale'

// The scale and its chips, in dp. The chip is the 20 dp chip of the crosshair price (h-5, px-1.5, rounded-control).
const SCALE_TEXT_SIZE = 11
const CHIP_TEXT_SIZE = 12
const CHIP_HEIGHT = 20
const CHIP_PADDING = 6
const CHIP_RADIUS = 8
/** Room between the end of the price line and the scale. */
export const SCALE_GAP = 4
const SCALE_END_INSET = 8
const CLOSE_LABEL_GAP = 2
const CLOSE_LABEL_PADDING = 4
const CLOSE_LABEL_RADIUS = 4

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
  /** The words on the dashed reference line, for example "Fri close $128.01". */
  referenceLabel?: string
  theme: PriceChartTheme
}

/** The text of the price scale, measured. Null while the font loads. */
export function usePriceScaleText({ lastPrice, referenceLabel, theme, ticks }: PriceScaleInput): PriceScaleText | null {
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
      referenceLabel === undefined
        ? null
        : chartText(fonts, referenceLabel, { color: theme.referenceText, size: SCALE_TEXT_SIZE, weight: 'regular' })
    const textWidth = Math.max(tag.width, ...tickTexts.map((tick) => tick.text.width))
    const chipWidth = textWidth + 2 * CHIP_PADDING
    return { ticks: tickTexts, tag, close, chipWidth, width: SCALE_GAP + chipWidth + SCALE_END_INSET }
  }, [fonts, lastPrice, referenceLabel, theme, ticks])
}

type PriceScaleLayerProps = {
  bounds: ChartBounds
  lastPrice: number
  referencePrice?: number
  scale: PriceScaleText
  theme: PriceChartTheme
  yScale: (price: number) => number
}

/**
 * The prices at the right of the chart, the tag at the last price and the label of the dashed close line, drawn on the
 * chart canvas. A scale label the tag would cover is left out.
 */
export function PriceScaleLayer({ bounds, lastPrice, referencePrice, scale, theme, yScale }: PriceScaleLayerProps) {
  const chipLeft = bounds.right + SCALE_GAP
  const textLeft = chipLeft + CHIP_PADDING
  const tagY = yScale(lastPrice)
  const tagBand = bandAround(tagY, CHIP_HEIGHT)
  const ticks = scale.ticks.map((tick) => ({ ...tick, y: yScale(tick.value) }))
  const tickHeight = scale.ticks[0]?.text.height ?? 0

  return (
    <>
      {ticks.length === 0
        ? null
        : ticksClearOf(ticks, tagBand, tickHeight).map(({ text, value, y }) => (
            <Paragraph key={value} paragraph={text.paragraph} width={text.width} x={textLeft} y={y - text.height / 2} />
          ))}
      {scale.close === null || referencePrice === undefined ? null : (
        <CloseLabel bounds={bounds} lineY={yScale(referencePrice)} tagBand={tagBand} text={scale.close} theme={theme} />
      )}
      <RoundedRect
        color={theme.tagFill}
        height={CHIP_HEIGHT}
        r={CHIP_RADIUS}
        width={scale.chipWidth}
        x={chipLeft}
        y={tagBand.top}
      />
      <Paragraph paragraph={scale.tag.paragraph} width={scale.tag.width} x={textLeft} y={tagY - scale.tag.height / 2} />
    </>
  )
}

type CloseLabelProps = {
  bounds: ChartBounds
  lineY: number
  tagBand: Band
  text: ChartText
  theme: PriceChartTheme
}

/** The words of the close line at its right end, on the card colour so the price line does not run through them. */
function CloseLabel({ bounds, lineY, tagBand, text, theme }: CloseLabelProps) {
  const band = closeLabelBand({
    gap: CLOSE_LABEL_GAP,
    labelHeight: text.height,
    lineY,
    plot: { top: bounds.top, bottom: bounds.bottom },
    tag: tagBand,
  })
  const left = bounds.right - text.width - CLOSE_LABEL_PADDING

  return (
    <>
      <RoundedRect
        color={theme.background}
        height={text.height}
        r={CLOSE_LABEL_RADIUS}
        width={text.width + 2 * CLOSE_LABEL_PADDING}
        x={left - CLOSE_LABEL_PADDING}
        y={band.top}
      />
      <Paragraph paragraph={text.paragraph} width={text.width} x={left} y={band.top} />
    </>
  )
}
