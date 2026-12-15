import { withAlpha } from '../../lib/color'

/** Skia takes color strings, not classNames; the values come from the theme tokens (see use-chart-theme). */
export type PriceChartTheme = {
  /** The card the chart sits on: the ring around the dot of the crosshair. */
  background: string
  /** Faint grid line. */
  grid: string
  /** Vertical line while the finger is on the chart. */
  crosshair: string
  /** The price line and the dot on it: the accent, never the up or down colour, which mean a direction. */
  line: string
  areaFrom: string
  areaTo: string
  /** A dashed reference across the chart, for example the close of the exchange. */
  reference: string
  /** The label of the reference line, at its right end. */
  referenceText: string
  /** The prices of the scale at the right. */
  scaleText: string
  /** The chip at the last price on the scale, and its text. */
  tagFill: string
  tagText: string
}

/** The colour tokens of the app the chart is built from, as `useCSSVariable` reads them. */
export type ChartTokens = {
  card: string
  muted: string
  faint: string
  accent: string
  onAccent: string
  hairlineStrong: string
}

// Values of the Angler chart library (its DARK_THEME and LIGHT_THEME) that the tokens of the app do not hold.
const LIBRARY_GRID = { dark: 'rgba(255,255,255,0.045)', light: 'rgba(3,12,21,0.055)' } as const
const CROSSHAIR_ALPHA = 0.55
// The area under a single line: the accent at 10 to 15 %, fading out at the bottom.
const AREA_ALPHA = 0.12
const TRANSPARENT = 0
const OPAQUE = 1

/**
 * The chart in the look of the Angler chart library, mapped to the two themes of the app. Skia reads comma-separated
 * rgba(), so every token is rebuilt that way.
 */
export function priceChartTheme(scheme: 'dark' | 'light', tokens: ChartTokens): PriceChartTheme {
  return {
    background: withAlpha(tokens.card, OPAQUE),
    grid: LIBRARY_GRID[scheme],
    crosshair: withAlpha(tokens.muted, CROSSHAIR_ALPHA),
    line: withAlpha(tokens.accent, OPAQUE),
    areaFrom: withAlpha(tokens.accent, AREA_ALPHA),
    areaTo: withAlpha(tokens.accent, TRANSPARENT),
    reference: withAlpha(tokens.hairlineStrong, OPAQUE),
    referenceText: withAlpha(tokens.muted, OPAQUE),
    scaleText: withAlpha(tokens.faint, OPAQUE),
    tagFill: withAlpha(tokens.accent, OPAQUE),
    tagText: withAlpha(tokens.onAccent, OPAQUE),
  }
}
