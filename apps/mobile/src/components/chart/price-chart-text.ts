import { FontWeight, Skia, type SkParagraph, type SkTypefaceFontProvider, useFonts } from '@shopify/react-native-skia'

import soraMedium from '../../../assets/fonts/Sora_500Medium.ttf'
import soraRegular from '../../../assets/fonts/Sora_400Regular.ttf'

const FAMILY = 'Sora'
const FONTS = { [FAMILY]: [soraRegular, soraMedium] }
// Sora draws proportional digits unless asked: a column of prices would not line up.
const TABULAR_DIGITS = [{ name: 'tnum', value: 1 }]
// Laid out on one line wider than any label, then measured.
const ONE_LINE_WIDTH = 10_000

/** A line of text measured for the chart canvas. */
export type ChartText = { paragraph: SkParagraph; width: number; height: number }

type ChartTextStyle = { color: string; size: number; weight: 'regular' | 'medium' }

/** The app font for text drawn on the chart canvas. Null while it loads; the chart draws without its labels until then. */
export function useChartFonts(): SkTypefaceFontProvider | null {
  return useFonts(FONTS)
}

export function chartText(fonts: SkTypefaceFontProvider, text: string, style: ChartTextStyle): ChartText {
  const builder = Skia.ParagraphBuilder.Make({ maxLines: 1 }, fonts)
  builder.pushStyle({
    color: Skia.Color(style.color),
    fontFamilies: [FAMILY],
    fontFeatures: TABULAR_DIGITS,
    fontSize: style.size,
    fontStyle: { weight: style.weight === 'medium' ? FontWeight.Medium : FontWeight.Normal },
  })
  builder.addText(text)
  const paragraph = builder.build()
  paragraph.layout(ONE_LINE_WIDTH)
  return { paragraph, width: Math.ceil(paragraph.getLongestLine()), height: Math.ceil(paragraph.getHeight()) }
}
