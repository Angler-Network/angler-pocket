import { useMemo } from 'react'
import { useCSSVariable } from 'uniwind'

import type { PriceChartTheme } from '@/components/price-chart-theme'
import { withAlpha } from '@/lib/color'

// Terminal chart values: grid is the ink color at 4.5 %, crosshair the muted color at 55 %.
const GRID_ALPHA = 0.045
const CROSSHAIR_ALPHA = 0.55
const FADE_FROM_ALPHA = 0.28
const FADE_TO_ALPHA = 0

function asColor(value: string | number | undefined): string {
  return typeof value === 'string' ? value : 'transparent'
}

/** The line takes the up or down color of the period, as the Terminal tints its series. */
export function useChartTheme(direction: 'up' | 'down'): PriceChartTheme {
  const ink = asColor(useCSSVariable('--color-app-ink'))
  const muted = asColor(useCSSVariable('--color-app-muted'))
  const card = asColor(useCSSVariable('--color-app-card'))
  const line = asColor(useCSSVariable(direction === 'up' ? '--color-app-up' : '--color-app-down'))

  return useMemo(
    () => ({
      background: card,
      crosshair: withAlpha(muted, CROSSHAIR_ALPHA),
      grid: withAlpha(ink, GRID_ALPHA),
      line,
      lineFadeFrom: withAlpha(line, FADE_FROM_ALPHA),
      lineFadeTo: withAlpha(line, FADE_TO_ALPHA),
    }),
    [card, ink, line, muted],
  )
}
