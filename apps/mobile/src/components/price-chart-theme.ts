/** Skia takes color strings, not classNames; the values come from the theme tokens (see use-chart-theme). */
export type PriceChartTheme = {
  /** Faint grid line, as the Angler Terminal draws it. */
  grid: string
  /** Vertical line and dot while the finger is on the chart. */
  crosshair: string
  /** The price line and the dot on it. */
  line: string
  lineFadeFrom: string
  lineFadeTo: string
  /** Page color behind the dot, so it reads as a ring. */
  background: string
}
